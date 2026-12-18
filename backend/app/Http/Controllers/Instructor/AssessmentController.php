<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\Lesson;
use App\Models\Submission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class AssessmentController extends Controller
{
    private function owned()
    {
        return Assessment::whereHas('lesson.course', fn ($q) => $q->where('teacher_id', auth()->id()))
            ->with('lesson:id,course_id,title,position', 'lesson.course:id,title');
    }

    public function options(Request $request)
    {
        return ['data' => $request->user()->courses()->select('id', 'title')
            ->with(['lessons' => fn ($q) => $q->select('id', 'course_id', 'title', 'position', 'is_published')->orderBy('position')])->get()];
    }

    private function filtered(Request $request)
    {
        $request->validate(['search' => 'nullable|string|max:150', 'type' => 'in:quiz,assignment', 'course_id' => 'integer', 'lesson_id' => 'integer']);
        $query = $this->owned()->where($request->only('type', 'lesson_id'));
        if ($request->filled('course_id')) {
            $query->whereHas('lesson', fn ($q) => $q->where('course_id', $request->integer('course_id')));
        }

        return $query;
    }

    public function index(Request $request)
    {
        $request->validate(['status' => 'in:published,draft']);
        $query = $this->filtered($request)->withCount('submissions');
        if ($request->filled('status')) {
            $query->where('is_published', $request->status === 'published');
        }
        if ($request->filled('search')) {
            $query->where('title', 'like', '%'.$request->search.'%');
        }
        $page = $query->latest('id')->paginate(10)->through(function ($item) {
            $item->course = $item->lesson->course;
            $item->questions_count = count($item->questions ?? []);

            return $item->makeHidden('questions');
        });

        return JsonResource::collection($page);
    }

    public function show(int $id)
    {
        $item = $this->owned()->findOrFail($id);
        $item->course = $item->lesson->course;

        return ['data' => $item->makeVisible('model_answer')];
    }

    public function save(Request $request, ?int $id = null)
    {
        return DB::transaction(function () use ($request, $id) {
            $item = $id !== null ? $this->owned()->lockForUpdate()->findOrFail($id) : new Assessment;
            abort_if($item->exists && $item->submissions()->exists(), 409, 'This assessment already has attempts. Only visibility can change.');
            $data = $request->validate([
                'lesson_id' => 'required|integer', 'title' => 'required|string|max:255',
                'type' => 'required|in:quiz,assignment', 'difficulty' => 'nullable|in:beginner,intermediate,advanced',
                'description' => 'nullable|string|max:60000', 'is_published' => 'required|boolean',
                'passing_score' => 'nullable|numeric|between:0,100', 'time_limit_minutes' => 'nullable|integer|between:1,1440',
                'due_date' => 'nullable|date', 'max_grade' => 'required_if:type,assignment|nullable|numeric|between:0.01,999999.99',
                'requirements' => 'required_if:type,assignment|nullable|string|max:60000',
                'deliverables' => 'nullable|string|max:60000', 'evaluation_criteria' => 'nullable|string|max:60000',
                'model_answer' => 'nullable|string', 'questions' => 'required_if:type,quiz|nullable|array|list|max:100',
                'questions.*.id' => 'required|string|alpha_dash:ascii|distinct|max:80',
                'questions.*.type' => 'required|in:mcq,true_false,short_answer',
                'questions.*.question' => 'required|string|max:5000', 'questions.*.points' => 'required|integer|between:1,9999',
                'questions.*.options' => 'nullable|array|list|max:8', 'questions.*.options.*' => 'required|string|max:1000',
                'questions.*.correct_answer' => 'nullable|string|max:5000', 'questions.*.explanation' => 'nullable|string|max:5000',
            ]);
            Lesson::whereHas('course', fn ($q) => $q->where('teacher_id', auth()->id()))->findOrFail($data['lesson_id']);
            abort_if($item->exists && $item->type !== $data['type'], 422, 'Assessment type cannot change.');
            if ($data['type'] === 'quiz') {
                foreach ($data['questions'] as $i => $question) {
                    if ($question['type'] === 'short_answer') {
                        continue;
                    }
                    $choices = $question['options'] ?? [];
                    if (count($choices) < 2 || count(array_unique($choices)) !== count($choices)
                        || ! in_array($question['correct_answer'] ?? null, $choices, true)
                        || ($question['type'] === 'true_false' && $choices !== ['True', 'False'])) {
                        throw ValidationException::withMessages(["questions.$i" => 'Provide distinct options and select a correct answer.']);
                    }
                }
                $data['max_grade'] = array_sum(array_column($data['questions'], 'points'));
            } else {
                $data['questions'] = null;
                $data['time_limit_minutes'] = null;
            }
            $item->fill($data)->save();

            return ['data' => $item];
        });
    }

    public function visibility(Request $request, int $id)
    {
        $item = $this->owned()->findOrFail($id);
        $item->update($request->validate(['is_published' => 'required|boolean']));

        return ['data' => $item];
    }

    public function destroy(int $id)
    {
        return DB::transaction(function () use ($id) {
            $item = $this->owned()->lockForUpdate()->findOrFail($id);
            abort_if($item->submissions()->exists(), 409, 'Unpublish this assessment to preserve its attempts.');
            $item->delete();

            return response()->noContent();
        });
    }

    private function attempts()
    {
        return Submission::whereIn('assessment_id', $this->owned()->select('id'))->where('status', '!=', 'in_progress')
            ->with('student:id,name,avatar', 'assessment.lesson:id,title,course_id,position', 'assessment.lesson.course:id,title');
    }

    public function submissions(Request $request)
    {
        $request->validate(['status' => 'in:submitted,graded,returned']);
        $query = $this->attempts()->whereIn('assessment_id', $this->filtered($request)->select('id'))->where($request->only('status'));
        if ($request->filled('search')) {
            $term = '%'.$request->search.'%';
            $query->where(fn ($q) => $q->whereHas('student', fn ($user) => $user->where('name', 'like', $term))
                ->orWhereHas('assessment', fn ($a) => $a->where('title', 'like', $term)));
        }

        return JsonResource::collection($query->latest('submitted_at')->paginate(10)->through(function ($row) {
            $row->assessment->course = $row->assessment->lesson->course;
            $row->assessment->makeHidden(['questions', 'lesson']);

            return $row->makeHidden(['content', 'answers', 'ai_feedback']);
        }));
    }

    public function review(int $id)
    {
        $row = $this->attempts()->findOrFail($id);
        $row->assessment->course = $row->assessment->lesson->course;
        $row->assessment_detail = $row->assessment->makeVisible('model_answer');

        return ['data' => $row->unsetRelation('assessment')];
    }

    public function attachment(int $id)
    {
        $path = $this->attempts()->findOrFail($id)->file_path;
        abort_unless($path && str_starts_with($path, 'assignments/') && Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->download($path);
    }

    public function grade(Request $request, int $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $row = $this->attempts()->lockForUpdate()->findOrFail($id);
            abort_unless($row->status === 'submitted', 409, 'This work has already been reviewed.');
            $data = $request->validate(['status' => 'required|in:graded,returned',
                'grade' => 'required_if:status,graded|nullable|numeric|min:0|max:'.$row->assessment->max_grade,
                'feedback' => 'required_if:status,returned|nullable|string|max:60000']);
            $final = $data['status'] === 'graded';
            $data['grade'] = $final ? $data['grade'] : null;
            $data['graded_at'] = $final ? now() : null;
            $row->update($data);

            return ['data' => $row];
        });
    }
}
