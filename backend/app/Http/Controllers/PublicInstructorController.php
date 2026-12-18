<?php

namespace App\Http\Controllers;

use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicInstructorController extends Controller
{
    private function directory()
    {
        return User::select('id', 'name', 'avatar', 'bio', 'specialization')
            ->where(['role' => 'teacher', 'approval_status' => 'approved', 'is_active' => true])
            ->withCount(['courses' => fn ($q) => $q->where('is_published', true), 'instructorReviewsReceived as reviews_count'])
            ->withAvg('instructorReviewsReceived as rating', 'rating');
    }

    public function index(Request $request)
    {
        $request->validate(['search' => 'nullable|string|max:150', 'specialization' => 'nullable|string|max:255']);
        $list = $this->directory();
        $options = (clone $list)->select('specialization')->distinct()->orderBy('specialization')->pluck('specialization')->filter()->values();
        if ($request->filled('search')) {
            $term = '%'.$request->input('search').'%';
            $list->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('specialization', 'like', $term));
        }
        if ($request->filled('specialization')) {
            $list->where('specialization', $request->input('specialization'));
        }

        return JsonResource::collection($list->orderBy('name')->orderBy('id')->paginate(12))
            ->additional(['specializations' => $options]);
    }

    public function show(int $id)
    {
        $teacher = $this->directory()->findOrFail($id);
        $teacher->courses = $teacher->courses()->where('is_published', true)
            ->select('id', 'title', 'thumbnail', 'level', 'price')
            ->withCount(['lessons' => fn ($q) => $q->where('is_published', true),
                'enrollments as students_count' => fn ($q) => $q->where('status', '!=', 'cancelled'), 'reviews'])
            ->withSum(['lessons as duration_seconds' => fn ($q) => $q->where('is_published', true)], 'duration_seconds')
            ->withAvg('reviews as rating', 'rating')->get();
        $teacher->students_count = Enrollment::whereIn('course_id', $teacher->courses->pluck('id'))
            ->where('status', '!=', 'cancelled')->distinct()->count('student_id');
        $teacher->reviews = $teacher->instructorReviewsReceived()->with('student:id,name,avatar')
            ->latest()->get(['id', 'student_id', 'rating', 'comment', 'created_at']);

        return new JsonResource($teacher);
    }
}
