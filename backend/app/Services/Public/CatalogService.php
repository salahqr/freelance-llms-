<?php

namespace App\Services\Public;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Shared queries for the public catalogue (and the student area, which shows the same course cards).
 *
 * A course is public when it is published AND its teacher is an approved, active instructor.
 * Derived numbers (rating, students, lessons, duration) are computed by the database, never stored.
 */
class CatalogService
{
    /** Escaped LIKE term, same as the admin area: % and _ typed by the user are literal. */
    public static function likeTerm(string $search): string
    {
        return '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $search).'%';
    }

    public static function whereLike(Builder $query, string $column, string $term, string $boolean = 'and'): Builder
    {
        return $query->whereRaw("{$column} LIKE ? ESCAPE '!'", [$term], $boolean);
    }

    public function approvedInstructors(): Builder
    {
        return User::query()
            ->where('role', 'teacher')
            ->where('approval_status', 'approved')
            ->where('is_active', true);
    }

    public function isApprovedInstructor(?User $user): bool
    {
        return $user
            && $user->role === 'teacher'
            && $user->approval_status === 'approved'
            && $user->is_active;
    }

    /** Published courses of approved, active instructors. */
    public function visibleCourses(): Builder
    {
        return Course::query()
            ->where('courses.is_published', true)
            ->whereHas('teacher', fn (Builder $q) => $q
                ->where('role', 'teacher')
                ->where('approval_status', 'approved')
                ->where('is_active', true));
    }

    /** Adds the fields used by Public\CourseResource. */
    public function withCourseStats(Builder $query): Builder
    {
        $published = fn (Builder $q) => $q->where('is_published', true);

        return $query
            ->with('teacher:id,name,avatar,specialization')
            ->withCount([
                'reviews',
                'lessons as lessons_count' => $published,
                'enrollments as students_count' => fn (Builder $q) => $q->where('status', '!=', 'cancelled'),
            ])
            ->withAvg('reviews', 'rating')
            ->withSum(['lessons as duration_seconds' => $published], 'duration_seconds');
    }

    /** Adds the fields used by Public\InstructorResource. */
    public function withInstructorStats(Builder $query): Builder
    {
        return $query
            ->withCount([
                'courses as courses_count' => fn (Builder $q) => $q->where('is_published', true),
                'instructorReviewsReceived as reviews_count',
            ])
            ->withAvg('instructorReviewsReceived as rating', 'rating')
            ->addSelect(['students_count' => Enrollment::query()
                ->selectRaw('COUNT(DISTINCT enrollments.student_id)')
                ->join('courses', 'courses.id', '=', 'enrollments.course_id')
                ->whereColumn('courses.teacher_id', 'users.id')
                ->where('enrollments.status', '!=', 'cancelled')]);
    }

    /** [{star: 5, count: n}, … {star: 1, count: n}] */
    public function ratingDistribution(iterable $reviews): array
    {
        $counts = collect($reviews)->countBy(fn ($review) => (int) $review->rating);

        return array_map(fn (int $star) => ['star' => $star, 'count' => (int) $counts->get($star, 0)], [5, 4, 3, 2, 1]);
    }
}
