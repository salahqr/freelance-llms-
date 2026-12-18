<?php

namespace App\Services\Instructor;

use App\Models\Assessment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Payment;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Shared logic for the instructor dashboard and the AI tools.
 *
 * Ownership rule: every query starts from the signed-in instructor's own courses
 * (courses.teacher_id = instructor id). A record of another instructor is simply
 * not found, so the controllers answer 404.
 */
class InstructorService
{
    // ---------- Ownership ----------

    public function courses(User $instructor): Builder
    {
        return Course::query()->where('teacher_id', $instructor->id);
    }

    public function lessons(User $instructor): Builder
    {
        return Lesson::query()->whereIn('course_id', $this->courses($instructor)->select('id'));
    }

    public function findLesson(User $instructor, int $id): Lesson
    {
        $lesson = $this->lessons($instructor)->find($id);
        abort_if(! $lesson, 404, 'Lesson not found.');

        return $lesson;
    }

    public function assessments(User $instructor): Builder
    {
        return Assessment::query()->whereIn('lesson_id', $this->lessons($instructor)->select('id'));
    }

    /** Submitted work only (a quiz that is still in progress is not shown to the instructor). */
    public function submissions(User $instructor): Builder
    {
        return Submission::query()
            ->whereIn('assessment_id', $this->assessments($instructor)->select('id'))
            ->where('status', '!=', 'in_progress');
    }

    public function findSubmission(User $instructor, int $id): Submission
    {
        $submission = $this->submissions($instructor)->with(['assessment', 'student'])->find($id);
        abort_if(! $submission, 404, 'Submission not found.');

        return $submission;
    }

    /** Enrollments in the instructor's courses (cancelled ones do not count). */
    public function enrollments(User $instructor): Builder
    {
        return Enrollment::query()
            ->whereIn('course_id', $this->courses($instructor)->select('id'))
            ->where('status', '!=', 'cancelled');
    }

    /** Successful payments only: pending, failed and refunded never count as earnings. */
    public function paidPayments(User $instructor): Builder
    {
        return Payment::query()
            ->whereIn('course_id', $this->courses($instructor)->select('id'))
            ->where('status', 'succeeded');
    }

    // ---------- Numbers ----------

    /**
     * Earnings per currency, e.g. [['currency' => 'JOD', 'total' => 120.0]].
     * Different currencies are never added together.
     */
    public function earningsByCurrency(Collection $payments): array
    {
        return $payments->groupBy('currency')
            ->map(fn (Collection $rows, string $currency) => ['currency' => $currency, 'total' => $this->money($rows->sum('amount'))])
            ->values()->all();
    }

    /** Earnings in the platform currency (JOD), the number shown on the cards and charts. */
    public function jodTotal(Collection $payments): float
    {
        return $this->money($payments->where('currency', 'JOD')->sum('amount'));
    }

    /** Students, completion and earnings of one course. */
    public function courseStats(Course $course): array
    {
        $enrollments = Enrollment::query()->where('course_id', $course->id)->where('status', '!=', 'cancelled')->get();
        $completed = $enrollments->where('status', 'completed')->count();
        $students = $enrollments->count();
        $progress = $enrollments->map(fn (Enrollment $e) => $this->progressPercent($e));

        return [
            'students' => $students,
            'completed' => $completed,
            'completion_rate' => $students ? (int) round($completed / $students * 100) : 0,
            'average_progress' => $students ? (int) round($progress->avg()) : 0,
            'revenue' => $this->money(Payment::query()->where('course_id', $course->id)
                ->where('status', 'succeeded')->where('currency', 'JOD')->sum('amount')),
        ];
    }

    /** Completed published lessons as a percentage of the course's published lessons. */
    public function progressPercent(Enrollment $enrollment): int
    {
        $lessonIds = Lesson::query()->where('course_id', $enrollment->course_id)->where('is_published', true)->pluck('id');

        if ($lessonIds->isEmpty()) {
            return 0;
        }

        $done = LessonProgress::query()
            ->where('enrollment_id', $enrollment->id)
            ->where('is_completed', true)
            ->whereIn('lesson_id', $lessonIds)
            ->count();

        return (int) round($done / $lessonIds->count() * 100);
    }

    /** Grade as a percentage of the assessment's maximum grade (null until graded). */
    public function percent(Submission $submission): ?int
    {
        $assessment = $submission->assessment;

        if (! $assessment || $submission->grade === null || (float) $assessment->max_grade <= 0) {
            return null;
        }

        return (int) round((float) $submission->grade / (float) $assessment->max_grade * 100);
    }

    public function averageRating(Collection $reviews): float
    {
        return $reviews->isEmpty() ? 0.0 : round((float) $reviews->avg('rating'), 1);
    }

    /**
     * One bar per month, oldest first: [['label' => 'Jan', 'value' => 3], ...].
     * $value receives each row and returns the amount to add (default: count the row).
     */
    public function monthly(int $months, Collection $rows, string $dateField, ?callable $value = null): array
    {
        $value ??= fn () => 1;

        return collect(range($months - 1, 0))->map(function (int $monthsAgo) use ($rows, $dateField, $value) {
            $month = now()->startOfMonth()->subMonths($monthsAgo);
            $inMonth = $rows->filter(fn ($row) => $row->{$dateField} && Carbon::parse($row->{$dateField})->isSameMonth($month));

            return ['label' => $month->format('M'), 'value' => $this->money($inMonth->sum($value))];
        })->all();
    }

    public function money(float|int|string|null $amount): float
    {
        return round((float) $amount, 2);
    }

    public function userSummary(?User $user): ?array
    {
        return $user ? [
            'id' => $user->id,
            'name' => $user->name,
            'avatar' => $user->avatar,
            'specialization' => $user->specialization,
        ] : null;
    }
}
