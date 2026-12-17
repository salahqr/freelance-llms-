<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LearningIndexRequest;
use App\Http\Resources\Admin\LearningResource;
use App\Models\Course;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    private function courses()
    {
        return Course::with([
            'teacher:id,name',
            'payments' => fn ($query) => $query->where('status', 'succeeded')
                ->selectRaw('course_id, currency, SUM(amount) as total')
                ->groupBy('course_id', 'currency')->orderBy('currency'),
        ])->withCount(['lessons', 'enrollments'])->withAvg('reviews', 'rating');
    }

    public function index(LearningIndexRequest $request)
    {
        $query = $this->courses();
        if ($request->filled('search')) {
            $term = '%'.$request->input('search').'%';
            $query->where(fn ($q) => $q->where('title', 'like', $term)
                ->orWhereHas('teacher', fn ($user) => $user->where('name', 'like', $term)));
        }
        $query->where($request->only('teacher_id', 'level'));
        if ($request->filled('published')) {
            $query->where('is_published', $request->boolean('published'));
        }
        foreach (['min_price' => '>=', 'max_price' => '<='] as $key => $operator) {
            if ($request->filled($key)) {
                $query->where('price', $operator, $request->input($key));
            }
        }
        $query->orderBy($request->input('sort', 'created_at'), $request->input('direction', 'desc'))->orderBy('id');
        $counts = Course::selectRaw('COUNT(*) as total, COALESCE(SUM(is_published),0) as published, COUNT(CASE WHEN price = 0 THEN 1 END) as free')->first();

        return LearningResource::listing($query, [
            'Total' => $counts->total, 'Published' => (int) $counts->published,
            'Drafts' => $counts->total - $counts->published,
            'Free' => $counts->free, 'Paid' => $counts->total - $counts->free,
        ]);
    }

    public function show(int $course)
    {
        $record = $this->courses()->with([
            'lessons' => fn ($query) => $query->select('id', 'course_id', 'title', 'position', 'is_published')->orderBy('position'),
            'lessons.assessments:id,lesson_id,title,type',
            'reviews:id,course_id,rating,comment',
            'enrollments:id,course_id,student_id,status',
            'enrollments.student:id,name',
        ])->findOrFail($course);
        $eligible = $record->enrollments->whereIn('status', ['active', 'completed']);
        $record->completion = $eligible->isEmpty() ? 0 : round(100 * $eligible->where('status', 'completed')->count() / $eligible->count(), 1);

        return new LearningResource($record);
    }

    public function unpublish(Request $request, Course $course)
    {
        abort_if(count($request->all()), 422, 'Unpublish accepts no fields.');
        $course->update(['is_published' => false]);

        return new LearningResource($course);
    }
}
