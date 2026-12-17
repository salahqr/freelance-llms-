<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LearningIndexRequest;
use App\Http\Resources\Admin\LearningResource;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Submission;

class EnrollmentController extends Controller
{
    private function enrollments()
    {
        return Enrollment::with([
            'student:id,name', 'course:id,title,teacher_id', 'course.teacher:id,name',
            'course.lessons' => fn ($query) => $query->where('is_published', true)->orderBy('position')->select('id', 'course_id', 'title'),
            'lessonProgress' => fn ($query) => $query->where('is_completed', true)->select('enrollment_id', 'lesson_id'),
        ]);
    }

    private function progress(Enrollment $record, bool $details = false)
    {
        $lessons = $record->course->lessons;
        $ids = $record->lessonProgress->pluck('lesson_id');
        $completed = $lessons->whereIn('id', $ids);
        $record->progress = $lessons->isEmpty() ? 0 : round(100 * $completed->count() / $lessons->count(), 1);
        if ($details) {
            $record->completed = $completed->pluck('title');
            $record->remaining = $lessons->whereNotIn('id', $ids)->pluck('title');
        }
        $record->course->unsetRelation('lessons');

        return $record->unsetRelation('lessonProgress');
    }

    public function index(LearningIndexRequest $request)
    {
        $query = $this->enrollments()->where($request->only('course_id', 'status'));
        if ($request->filled('search')) {
            $term = '%'.$request->input('search').'%';
            $query->where(fn ($q) => $q->whereHas('student', fn ($s) => $s->where('name', 'like', $term))
                ->orWhereHas('course', fn ($c) => $c->where('title', 'like', $term)));
        }
        if ($request->filled('teacher_id')) {
            $query->whereHas('course', fn ($q) => $q->where('teacher_id', $request->integer('teacher_id')));
        }
        foreach (['from' => '>=', 'to' => '<='] as $key => $operator) {
            if ($request->filled($key)) {
                $query->whereDate('enrolled_at', $operator, $request->input($key));
            }
        }
        $query->orderBy($request->input('sort', 'enrolled_at'), $request->input('direction', 'desc'))->orderBy('id');
        $counts = Enrollment::selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $stats = ['Total' => $counts->sum()];
        foreach (['active', 'completed', 'cancelled'] as $status) {
            $stats[ucfirst($status)] = $counts->get($status, 0);
        }
        $query->afterQuery(fn ($rows) => $rows->each(fn ($row) => $this->progress($row)));

        return LearningResource::listing($query, $stats, ['courses' => Course::orderBy('title')->get(['id', 'title'])]);
    }

    public function show(int $enrollment)
    {
        $record = $this->progress($this->enrollments()->findOrFail($enrollment), true);
        $record->setRelation('payment', $record->payment()->where($record->only('student_id', 'course_id'))
            ->first(['amount', 'currency', 'status', 'paid_at', 'payment_method']));
        $record->results = Submission::join('assessments as a', 'a.id', '=', 'submissions.assessment_id')
            ->join('lessons as l', 'l.id', '=', 'a.lesson_id')
            ->where('l.course_id', $record->course_id)->where('submissions.student_id', $record->student_id)
            ->orderBy('l.position')->get(['submissions.id', 'a.title', 'a.type', 'a.max_grade', 'submissions.grade', 'submissions.status']);

        return new LearningResource($record);
    }
}
