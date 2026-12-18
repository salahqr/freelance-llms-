<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class AssessmentController extends Controller
{
    private function available()
    {
        return Assessment::where('is_published', true)
            ->whereHas('lesson', fn ($lesson) => $lesson->where('is_published', true)
                ->whereHas('course', fn ($course) => $course->where('is_published', true)
                    ->whereHas('enrollments', fn ($q) => $q->where('student_id', auth()->id())->whereIn('status', ['active', 'completed']))))
            ->with(['lesson:id,title,position,course_id', 'lesson.course:id,title',
                'submissions' => fn ($q) => $q->where('student_id', auth()->id())->latest('id')]);
    }

    private function present(Assessment $item)
    {
        $row = $item->submissions->first();
        $status = $row?->status ?? 'not_started';
        if ($item->due_date?->isPast() && ! in_array($status, ['submitted', 'graded'])) {
            $status = 'overdue';
        }
        $item->status = $status;
        $item->course = $item->lesson->course;
        $item->submission = $row?->only(['id', 'status', 'answers', 'content', 'file_path', 'submitted_at', 'started_at', 'grade', 'feedback']);
        if ($item->type === 'quiz' && $status !== 'graded') {
            $item->questions = collect($item->questions)->map(fn ($q) => Arr::only($q, ['id', 'type', 'question', 'options', 'points']))->all();
        }

        return $item->unsetRelation('submissions');
    }

    public function index(Request $request)
    {
        $request->validate(['search' => 'nullable|string|max:150', 'type' => 'in:quiz,assignment',
            'status' => 'in:not_started,in_progress,submitted,graded,returned,overdue']);
        $query = $this->available()->where($request->only('type'));
        if ($request->filled('search')) {
            $term = '%'.$request->search.'%';
            $query->where(fn ($q) => $q->where('title', 'like', $term)
                ->orWhereHas('lesson.course', fn ($course) => $course->where('title', 'like', $term)));
        }
        $rows = $query->latest('id')->get()->map(fn ($a) => $this->present($a)->makeHidden(['questions', 'requirements', 'evaluation_criteria', 'deliverables']));
        if ($request->filled('status')) {
            $rows = $rows->where('status', $request->status);
        }

        return ['data' => $rows->values()];
    }

    public function show(int $id)
    {
        return ['data' => $this->present($this->available()->findOrFail($id))];
    }

    private function open(int $id)
    {
        $item = $this->available()->lockForUpdate()->findOrFail($id);
        abort_if($item->due_date?->isPast(), 422, 'The deadline has passed.');
        $row = $item->submissions->first() ?? new Submission(['student_id' => auth()->id(), 'assessment_id' => $id]);
        abort_if(in_array($row->status, ['submitted', 'graded']), 409, 'Already submitted.');

        return [$item, $row];
    }

    public function start(int $id)
    {
        return DB::transaction(function () use ($id) {
            [$item,$row] = $this->open($id);
            abort_unless($item->type === 'quiz', 404);
            if (! $row->exists || $row->status === 'returned') {
                $row->fill(['started_at' => now(), 'status' => 'in_progress', 'submitted_at' => null,
                    'grade' => null, 'ai_feedback' => null, 'ai_suggested_grade' => null])->save();
            }

            return ['data' => $row->only('started_at', 'answers')];
        });
    }

    public function submit(Request $request, int $id)
    {
        $newPath = null;
        $previous = null;
        try {
            $result = DB::transaction(function () use ($id, $request, &$newPath, &$previous) {
                [$item,$row] = $this->open($id);
                if ($item->type === 'quiz') {
                    abort_unless($row->status === 'in_progress' && $row->started_at, 409, 'Start the quiz first.');
                    if ($item->time_limit_minutes) {
                        abort_if(now()->gt($row->started_at->copy()->addMinutes($item->time_limit_minutes)->addSeconds(5)), 422, 'Time has expired.');
                    }
                    $answers = $request->validate(['answers' => 'required|array', 'answers.*' => 'required|string|max:10000'])['answers'];
                    $accepted = [];
                    foreach ($item->questions as $question) {
                        $key = $question['id'];
                        $value = $answers[$key] ?? null;
                        if ($value === null || ($question['type'] !== 'short_answer' && $value !== '(no answer)' && ! in_array($value, $question['options'], true))) {
                            throw ValidationException::withMessages(['answers' => 'Check your answers before submitting.']);
                        }
                        $accepted[$key] = $value;
                    }
                    $row->answers = $accepted;
                } else {
                    $request->validate(['content' => 'nullable|required_without:file|string|max:100000',
                        'file' => 'nullable|required_without:content|file|mimes:pdf,doc,docx,jpg,png|max:10240']);
                    $previous = $row->file_path;
                    if ($request->hasFile('file')) {
                        $newPath = $request->file('file')->store('assignments', 'local');
                        abort_unless($newPath, 500, 'Could not save attachment.');
                    }
                    $row->file_path = $newPath;
                    $row->content = $request->input('content');
                }
                $row->fill(['submitted_at' => now(), 'status' => 'submitted', 'grade' => null, 'feedback' => null,
                    'graded_at' => null, 'ai_suggested_grade' => null, 'ai_feedback' => null])->save();

                return ['data' => $row->only('status', 'submitted_at')];
            });
        } catch (Throwable $error) {
            if ($newPath) {
                Storage::disk('local')->delete($newPath);
            }
            throw $error;
        }
        if ($previous && str_starts_with($previous,'assignments/')) {
            Storage::disk('local')->delete($previous);
        }

        return $result;
    }
}
