<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Models\Assessment;
use App\Models\Course;
use App\Models\CourseReview;
use App\Models\Enrollment;
use App\Models\InstructorReview;
use App\Models\Submission;
use App\Services\Instructor\InstructorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Everything the instructor needs on one page: totals, earnings, trends, course and assessment performance.
 * Earnings = succeeded payments of the instructor's courses only. JOD is summed; other currencies are listed apart.
 */
class DashboardController extends Controller
{
    public function __construct(private readonly InstructorService $instructor) {}

    public function index(Request $request): JsonResponse
    {
        $me = $request->user();
        $courses = $this->instructor->courses($me)->get();
        $enrollments = $this->instructor->enrollments($me)->with(['student:id,name', 'course:id,title'])->get();
        $payments = $this->instructor->paidPayments($me)->get();
        $courseReviews = CourseReview::query()->whereIn('course_id', $courses->pluck('id'))->with(['student', 'course:id,title'])->latest()->get();
        $instructorReviews = InstructorReview::query()->where('teacher_id', $me->id)->get();
        $submissions = $this->instructor->submissions($me)->with(['student:id,name', 'assessment:id,title,max_grade'])->get();
        $completed = $enrollments->where('status', 'completed')->count();
        $graded = $submissions->where('status', 'graded');
        $scores = $graded->map(fn (Submission $s) => $this->instructor->percent($s))->filter(fn ($p) => $p !== null);

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => [
                    'total_courses' => $courses->count(),
                    'published_courses' => $courses->where('is_published', true)->count(),
                    'draft_courses' => $courses->where('is_published', false)->count(),
                    'total_students' => $enrollments->pluck('student_id')->unique()->count(),
                    'total_enrollments' => $enrollments->count(),
                    'completed_enrollments' => $completed,
                    'completion_rate' => $enrollments->count() ? (int) round($completed / $enrollments->count() * 100) : 0,
                    'gross_sales' => $this->instructor->jodTotal($payments),
                    'earnings_by_currency' => $this->instructor->earningsByCurrency($payments),
                    'average_rating' => $this->instructor->averageRating($courseReviews->concat($instructorReviews)),
                    'average_score' => $scores->isNotEmpty() ? (int) round($scores->avg()) : 0,
                    'pending_submissions' => $submissions->where('status', 'submitted')->count(),
                ],
                'enrollment_trend' => $this->instructor->monthly(6, $enrollments, 'enrolled_at'),
                'revenue_trend' => $this->instructor->monthly(6, $payments->where('currency', 'JOD'), 'paid_at', fn ($p) => (float) $p->amount),
                'course_performance' => $courses->where('is_published', true)->values()->map(fn (Course $c) => array_merge(
                    ['id' => $c->id, 'title' => $c->title],
                    $this->instructor->courseStats($c),
                    ['rating' => $this->instructor->averageRating($courseReviews->where('course_id', $c->id))],
                ))->sortByDesc('students')->values()->all(),
                'assessment_performance' => $this->assessmentPerformance($me, $graded),
                'recent_activity' => $this->activity($enrollments, $submissions, $courseReviews),
                'recent_reviews' => $courseReviews->take(4)->map(fn (CourseReview $r) => [
                    'id' => $r->id,
                    'rating' => $r->rating,
                    'comment' => $r->comment,
                    'created_at' => $r->created_at?->toIso8601String(),
                    'student' => $this->instructor->userSummary($r->student),
                    'course' => ['id' => $r->course_id, 'title' => $r->course?->title],
                ])->values()->all(),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    /** Average score (%) of the graded work of each published assessment that has grades. */
    private function assessmentPerformance($me, $graded): array
    {
        return $this->instructor->assessments($me)->where('is_published', true)->get()
            ->map(function (Assessment $a) use ($graded) {
                $percents = $graded->where('assessment_id', $a->id)
                    ->map(fn (Submission $s) => $this->instructor->percent($s))->filter(fn ($p) => $p !== null);

                return [
                    'id' => $a->id,
                    'title' => $a->title,
                    'type' => $a->type,
                    'submissions' => $percents->count(),
                    'average' => $percents->isNotEmpty() ? (int) round($percents->avg()) : 0,
                ];
            })
            ->filter(fn ($row) => $row['submissions'] > 0)->values()->all();
    }

    /** The 7 newest events: enrollments, submissions and reviews. */
    private function activity($enrollments, $submissions, $reviews): array
    {
        return collect()
            ->concat($enrollments->map(fn (Enrollment $e) => ['type' => 'enrollment', 'date' => $e->enrolled_at, 'text' => "{$e->student?->name} enrolled in {$e->course?->title}"]))
            ->concat($submissions->filter(fn (Submission $s) => $s->submitted_at)->map(fn (Submission $s) => ['type' => 'submission', 'date' => $s->submitted_at, 'text' => "{$s->student?->name} submitted {$s->assessment?->title}"]))
            ->concat($reviews->map(fn (CourseReview $r) => ['type' => 'review', 'date' => $r->created_at, 'text' => "{$r->student?->name} rated {$r->course?->title} {$r->rating}★"]))
            ->filter(fn ($item) => $item['date'])
            ->sortByDesc('date')->take(7)
            ->map(fn ($item) => array_merge($item, ['date' => $item['date']->toIso8601String()]))
            ->values()->all();
    }
}
