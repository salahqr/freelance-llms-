<?php

namespace App\Services\Student;

use App\Http\Resources\Public\CourseResource;
use App\Models\Assessment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Submission;
use App\Models\User;
use App\Services\Public\CatalogService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Student-side rules shared by the student controllers:
 * enrollment progress, which assessments a student may see, assessment status,
 * quiz grading and the weekly activity chart.
 *
 * Progress is always computed from lesson_progress over the course's PUBLISHED lessons,
 * so it stays right when an instructor adds or hides a lesson.
 */
class LearningService
{
    /** @var array<int, Collection> published lesson ids per course (per request) */
    private array $lessonIds = [];

    public function __construct(private readonly CatalogService $catalog) {}

    /** The student's enrollments that still count (cancelled ones are ignored). */
    public function enrollments(User $student): Builder
    {
        return Enrollment::query()
            ->where('student_id', $student->id)
            ->where('status', '!=', 'cancelled');
    }

    public function enrollmentFor(User $student, int $courseId): ?Enrollment
    {
        return $this->enrollments($student)->where('course_id', $courseId)->first();
    }

    public function publishedLessonIds(int $courseId): Collection
    {
        return $this->lessonIds[$courseId] ??= Lesson::query()
            ->where('course_id', $courseId)->where('is_published', true)
            ->orderBy('position')->pluck('id');
    }

    /** {completed_lessons, total_lessons, percent} */
    public function progress(Enrollment $enrollment): array
    {
        $lessonIds = $this->publishedLessonIds($enrollment->course_id);
        $done = $lessonIds->isEmpty() ? 0 : LessonProgress::query()
            ->where('enrollment_id', $enrollment->id)
            ->where('is_completed', true)
            ->whereIn('lesson_id', $lessonIds)
            ->count();
        $total = $lessonIds->count();

        return [
            'completed_lessons' => $done,
            'total_lessons' => $total,
            'percent' => $total ? (int) round($done / $total * 100) : 0,
        ];
    }

    /** Enrollment card: the enrollment, its course card, progress and the next lesson to open. */
    public function enrollmentPayload(Enrollment $enrollment, ?Course $course = null): array
    {
        $course ??= $this->catalog->withCourseStats(Course::query())->find($enrollment->course_id);
        $lessons = Lesson::query()->where('course_id', $enrollment->course_id)->where('is_published', true)
            ->orderBy('position')->get(['id', 'title', 'position']);
        $doneIds = LessonProgress::query()->where('enrollment_id', $enrollment->id)
            ->where('is_completed', true)->pluck('lesson_id');
        $next = $lessons->first(fn (Lesson $l) => ! $doneIds->contains($l->id)) ?? $lessons->last();

        return [
            'id' => $enrollment->id,
            'student_id' => $enrollment->student_id,
            'course_id' => $enrollment->course_id,
            'payment_id' => $enrollment->payment_id,
            'status' => $enrollment->status,
            'enrolled_at' => $enrollment->enrolled_at?->toIso8601String(),
            'completed_at' => $enrollment->completed_at?->toIso8601String(),
            'course' => $course ? (new CourseResource($course))->resolve() : null,
            'progress' => $this->progress($enrollment),
            'next_lesson' => $next ? ['id' => $next->id, 'title' => $next->title, 'position' => $next->position] : null,
        ];
    }

    /** All enrollment cards of a student, newest first, with course stats loaded in one query. */
    public function enrollmentCards(User $student): Collection
    {
        $enrollments = $this->enrollments($student)->orderByDesc('enrolled_at')->orderByDesc('id')->get();
        $courses = $this->catalog->withCourseStats(Course::query())
            ->whereIn('id', $enrollments->pluck('course_id'))->get()->keyBy('id');

        return $enrollments->map(fn (Enrollment $e) => $this->enrollmentPayload($e, $courses->get($e->course_id)));
    }

    /** Published assessments in the courses the student is enrolled in. */
    public function assessments(User $student): Builder
    {
        $courseIds = $this->enrollments($student)->select('course_id');

        return Assessment::query()
            ->where('is_published', true)
            ->whereHas('lesson', fn (Builder $q) => $q->whereIn('course_id', $courseIds))
            ->with('lesson:id,course_id,title,position', 'lesson.course:id,title,teacher_id');
    }

    public function submissionFor(User $student, int $assessmentId): ?Submission
    {
        return Submission::query()->where('student_id', $student->id)->where('assessment_id', $assessmentId)->first();
    }

    /** not_started | overdue | in_progress | submitted | graded | returned */
    public function status(Assessment $assessment, ?Submission $submission): string
    {
        if ($submission) {
            return $submission->status;
        }

        return $assessment->due_date && $assessment->due_date->isPast() ? 'overdue' : 'not_started';
    }

    public function context(Assessment $assessment): array
    {
        $lesson = $assessment->lesson;
        $course = $lesson?->course;

        return [
            'lesson' => $lesson ? ['id' => $lesson->id, 'title' => $lesson->title, 'position' => $lesson->position] : null,
            'course' => $course ? ['id' => $course->id, 'title' => $course->title, 'teacher_id' => $course->teacher_id] : null,
        ];
    }

    /**
     * What a student may see of an assessment. Correct answers, explanations and keywords
     * are removed until the student's submission is graded; model_answer is never sent.
     */
    public function studentAssessment(Assessment $assessment, bool $reveal = false, bool $withQuestions = true): array
    {
        $questions = $assessment->questions;

        return [
            'id' => $assessment->id,
            'lesson_id' => $assessment->lesson_id,
            'type' => $assessment->type,
            'title' => $assessment->title,
            'description' => $assessment->description,
            'difficulty' => $assessment->difficulty,
            'passing_score' => $assessment->passing_score !== null ? (float) $assessment->passing_score : null,
            'time_limit_minutes' => $assessment->time_limit_minutes,
            'requirements' => $assessment->requirements,
            'deliverables' => $assessment->deliverables,
            'evaluation_criteria' => $assessment->evaluation_criteria,
            'due_date' => $assessment->due_date?->toIso8601String(),
            'max_grade' => (float) $assessment->max_grade,
            'created_by_ai' => (bool) $assessment->created_by_ai,
            'is_published' => (bool) $assessment->is_published,
            'created_at' => $assessment->created_at?->toIso8601String(),
            ...$this->context($assessment),
            'questions' => $withQuestions ? $this->questions($questions, $reveal) : null,
            'questions_count' => is_array($questions) ? count($questions) : 0,
        ];
    }

    public function questions(?array $questions, bool $reveal): ?array
    {
        if (! is_array($questions)) {
            return null;
        }

        return array_map(function (array $q) use ($reveal) {
            $safe = collect($q)->except(['correct_answer', 'explanation', 'keywords'])->all();

            return $reveal
                ? [...$safe, 'correct_answer' => $q['correct_answer'] ?? null, 'explanation' => $q['explanation'] ?? null]
                : $safe;
        }, $questions);
    }

    /** Assessment list row (no questions) with the student's status and submission summary. */
    public function assessmentRow(Assessment $assessment, ?Submission $submission): array
    {
        return [
            ...$this->studentAssessment($assessment, false, false),
            'status' => $this->status($assessment, $submission),
            'submission' => $submission ? [
                'id' => $submission->id,
                'status' => $submission->status,
                'grade' => $submission->grade !== null ? (float) $submission->grade : null,
                'submitted_at' => $submission->submitted_at?->toIso8601String(),
            ] : null,
        ];
    }

    /**
     * Grades a quiz on the server. mcq / true_false: exact match.
     * short_answer: keyword match → a SUGGESTED score that the instructor confirms.
     *
     * @return array{score: float, needs_review: bool}
     */
    public function gradeQuiz(Assessment $assessment, array $answers): array
    {
        $score = 0.0;
        $needsReview = false;

        foreach ($assessment->questions ?? [] as $q) {
            $answer = trim((string) ($answers[$q['id']] ?? ''));
            $points = (float) ($q['points'] ?? 1);

            if (($q['type'] ?? null) === 'short_answer') {
                $needsReview = true;
                $keywords = $q['keywords'] ?? [];
                $hits = collect($keywords)->filter(fn ($k) => str_contains(mb_strtolower($answer), mb_strtolower((string) $k)))->count();
                $score += min($points, round($hits / max(2, count($keywords) / 2) * $points));
            } elseif ($answer === (string) ($q['correct_answer'] ?? '')) {
                $score += $points;
            }
        }

        return ['score' => $score, 'needs_review' => $needsReview];
    }

    public function scorePercent(Submission $submission, ?Assessment $assessment = null): ?int
    {
        $assessment ??= $submission->assessment;

        if (! $assessment || $submission->grade === null || (float) $assessment->max_grade <= 0) {
            return null;
        }

        return (int) round((float) $submission->grade / (float) $assessment->max_grade * 100);
    }

    /** Marks the enrollment completed at 100% (and back to active if a new lesson was published). */
    public function refreshCompletion(Enrollment $enrollment): array
    {
        $progress = $this->progress($enrollment);

        if ($progress['total_lessons'] > 0 && $progress['percent'] === 100 && $enrollment->status !== 'completed') {
            $enrollment->update(['status' => 'completed', 'completed_at' => now()]);
        }

        return $progress;
    }

    /** Lessons completed and assessments submitted per week, oldest week first. */
    public function weeklyActivity(User $student, int $weeks = 8): array
    {
        $from = now()->subWeeks($weeks);
        $enrollmentIds = $this->enrollments($student)->pluck('id');

        $lessonDates = LessonProgress::query()->whereIn('enrollment_id', $enrollmentIds)
            ->where('is_completed', true)->where('completed_at', '>', $from)->pluck('completed_at');
        $submissionDates = Submission::query()->where('student_id', $student->id)
            ->whereNotNull('submitted_at')->where('submitted_at', '>', $from)->pluck('submitted_at');

        return collect(range($weeks - 1, 0))->map(function (int $weeksAgo) use ($lessonDates, $submissionDates) {
            $end = now()->subWeeks($weeksAgo);
            $start = $end->copy()->subWeek();
            $inRange = fn ($date) => $date && Carbon::parse($date)->gt($start) && Carbon::parse($date)->lte($end);

            return [
                'week' => $end->format('d M'),
                'lessons' => $lessonDates->filter($inRange)->count(),
                'assessments' => $submissionDates->filter($inRange)->count(),
            ];
        })->values()->all();
    }
}
