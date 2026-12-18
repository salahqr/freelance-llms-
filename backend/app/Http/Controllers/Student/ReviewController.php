<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ReviewRequest;
use App\Http\Resources\Public\ReviewResource;
use App\Models\Course;
use App\Models\CourseReview;
use App\Models\InstructorReview;
use App\Services\Student\LearningService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

/** One review per student per course / per instructor. PUT creates (201) or updates (200). */
class ReviewController extends Controller
{
    public function __construct(private readonly LearningService $learning) {}

    public function course(ReviewRequest $request, int $courseId): JsonResponse
    {
        abort_if(! Course::query()->whereKey($courseId)->exists(), 404, 'Course not found.');
        abort_if(! $this->learning->enrollmentFor($request->user(), $courseId), 403, 'Only enrolled students can review this course.');

        $review = CourseReview::query()->firstOrNew(['student_id' => $request->user()->id, 'course_id' => $courseId]);

        return $this->save($review, $request);
    }

    public function instructor(ReviewRequest $request, int $teacherId): JsonResponse
    {
        $eligible = $this->learning->enrollments($request->user())
            ->whereHas('course', fn (Builder $q) => $q->where('teacher_id', $teacherId))
            ->exists();

        abort_if(! $eligible, 403, 'Only students enrolled in this instructor\'s courses can leave a review.');

        $review = InstructorReview::query()->firstOrNew(['student_id' => $request->user()->id, 'teacher_id' => $teacherId]);

        return $this->save($review, $request);
    }

    private function save(CourseReview|InstructorReview $review, ReviewRequest $request): JsonResponse
    {
        $created = ! $review->exists;
        $data = $request->validated();

        $review->fill([
            'rating' => (int) $data['rating'],
            'comment' => isset($data['comment']) && trim($data['comment']) !== '' ? trim($data['comment']) : null,
        ])->save();

        return response()->json([
            'success' => true,
            'message' => $created ? 'Review added successfully.' : 'Review updated successfully.',
            'data' => (new ReviewResource($review->refresh()))->resolve($request),
        ], $created ? 201 : 200);
    }
}
