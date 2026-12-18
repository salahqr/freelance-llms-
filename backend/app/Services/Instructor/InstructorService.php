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
use App\Services\Student\LearningService;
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
    public function __construct(private readonly LearningService $learning) {}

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

    public function findCourse(User $instructor, int $id): Course
    {
        $course = $this->courses($instructor)->find($id);
        abort_if(! $course, 404, 'Course not found.');

        return $course;
    }

    public function findAssessment(User $instructor, int $id): Assessment
    {
        $assessment = $this->assessments($instructor)->find($id);
        abort_if(! $assessment, 404, 'Assessment not found.');

        return $assessment;
    }

    public function progress(Enrollment $enrollment): array
    {
        return $this->learning->progress($enrollment);
    }

    public function ratingDistribution(Collection $reviews): array
    {
        return collect([5, 4, 3, 2, 1])
            ->map(fn (int $star) => ['star' => $star, 'count' => $reviews->where('rating', $star)->count()])
            ->all();
    }

    /** The lesson and course an assessment belongs to. */
    public function context(Assessment $assessment): array
    {
        $lesson = $assessment->relationLoaded('lesson') ? $assessment->lesson : $assessment->lesson()->with('course')->first();
        $course = $lesson?->course;

        return [
            'lesson' => $lesson ? ['id' => $lesson->id, 'title' => $lesson->title, 'position' => $lesson->position] : null,
            'course' => $course ? ['id' => $course->id, 'title' => $course->title, 'teacher_id' => $course->teacher_id] : null,
        ];
    }

    /** Full assessment for the instructor (correct answers and model answer included). */
    public function assessmentRow(Assessment $assessment): array
    {
        return array_merge($assessment->makeVisible('model_answer')->toArray(), [
            'passing_score' => $assessment->passing_score !== null ? (float) $assessment->passing_score : null,
            'max_grade' => (float) $assessment->max_grade,
            'questions_count' => count($assessment->questions ?? []),
            'due_date' => $assessment->due_date?->toIso8601String(),
            'created_at' => $assessment->created_at?->toIso8601String(),
            'updated_at' => $assessment->updated_at?->toIso8601String(),
        ], $this->context($assessment));
    }

    /** Submission with the student and a short summary of the assessment. */
    public function submissionRow(Submission $submission): array
    {
        $assessment = $submission->assessment;

        return [
            'id' => $submission->id,
            'assessment_id' => $submission->assessment_id,
            'student_id' => $submission->student_id,
            'answers' => $submission->answers,
            'content' => $submission->content,
            'file_path' => $submission->file_path,
            'grade' => $submission->grade !== null ? (float) $submission->grade : null,
            'feedback' => $submission->feedback,
            'ai_suggested_grade' => $submission->ai_suggested_grade !== null ? (float) $submission->ai_suggested_grade : null,
            'ai_feedback' => $submission->ai_feedback,
            'status' => $submission->status,
            'started_at' => $submission->started_at?->toIso8601String(),
            'submitted_at' => $submission->submitted_at?->toIso8601String(),
            'graded_at' => $submission->graded_at?->toIso8601String(),
            'percent' => $this->percent($submission),
            'student' => $this->userSummary($submission->student),
            'assessment' => $assessment ? array_merge([
                'id' => $assessment->id,
                'title' => $assessment->title,
                'type' => $assessment->type,
                'max_grade' => (float) $assessment->max_grade,
                'passing_score' => $assessment->passing_score !== null ? (float) $assessment->passing_score : null,
                'difficulty' => $assessment->difficulty,
            ], $this->context($assessment)) : null,
        ];
    }

    /** Standard pagination block, the same as the other list endpoints. */
    public function meta($paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ];
    }

    /** Paginates an already filtered collection (used where the filters need computed fields). */
    public function paginateCollection(Collection $items, int $page, int $perPage): array
    {
        $total = $items->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min(max(1, $page), $lastPage);
        $slice = $items->slice(($page - 1) * $perPage, $perPage)->values();

        return [$slice, [
            'current_page' => $page,
            'last_page' => $lastPage,
            'per_page' => $perPage,
            'total' => $total,
            'from' => $total ? ($page - 1) * $perPage + 1 : null,
            'to' => $total ? ($page - 1) * $perPage + $slice->count() : null,
        ]];
    }
}
