<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $teacherId = $request->user()->id;

        $validated = $request->validate([
            'course_id' => ['nullable', 'integer'],
            'currency' => ['nullable', 'string', 'size:3'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);

        $allCourses = DB::table('courses')
            ->where('teacher_id', $teacherId)
            ->orderBy('title')
            ->get(['id', 'title', 'level', 'price', 'is_published']);

        $teacherCourseIds = $allCourses->pluck('id')->all();

        $courseFilterId = isset($validated['course_id']) ? (int) $validated['course_id'] : null;
        if ($courseFilterId !== null && ! in_array($courseFilterId, $teacherCourseIds, true)) {
            abort(404, 'Course not found.');
        }

        $activeCourses = $courseFilterId !== null
            ? $allCourses->where('id', $courseFilterId)->values()
            : $allCourses;
        $activeCourseIds = $activeCourses->pluck('id')->all();

        $currencyFilter = ! empty($validated['currency']) ? strtoupper($validated['currency']) : null;
        $dateFrom = ! empty($validated['date_from']) ? Carbon::parse($validated['date_from'])->startOfDay() : null;
        $dateTo = ! empty($validated['date_to']) ? Carbon::parse($validated['date_to'])->endOfDay() : null;

        if (empty($activeCourseIds)) {
            return response()->json([
                'data' => [
                    'courses' => [],
                    'overview' => [
                        'total_courses' => 0,
                        'published_courses' => 0,
                        'total_students' => 0,
                        'total_enrollments' => 0,
                        'active_enrollments' => 0,
                        'completed_enrollments' => 0,
                        'completion_rate' => 0.0,
                        'average_progress' => 0.0,
                        'average_grade' => null,
                        'average_rating' => null,
                        'reviews_count' => 0,
                        'succeeded_payments_count' => 0,
                        'pending_payments_count' => 0,
                        'failed_payments_count' => 0,
                        'refunded_payments_count' => 0,
                    ],
                    'revenue_by_currency' => [],
                    'monthly_earnings' => [],
                    'monthly_enrollments' => [],
                    'course_performance' => [],
                    'submission_breakdown' => [
                        'in_progress' => 0,
                        'submitted' => 0,
                        'graded' => 0,
                        'returned' => 0,
                    ],
                    'recent_payments' => [],
                ],
            ]);
        }

        $enrollmentsQuery = DB::table('enrollments')
            ->whereIn('course_id', $activeCourseIds);

        if ($dateFrom) {
            $enrollmentsQuery->whereRaw('COALESCE(enrolled_at, created_at) >= ?', [$dateFrom->toDateTimeString()]);
        }
        if ($dateTo) {
            $enrollmentsQuery->whereRaw('COALESCE(enrolled_at, created_at) <= ?', [$dateTo->toDateTimeString()]);
        }

        $enrollments = $enrollmentsQuery->get([
            'id',
            'student_id',
            'course_id',
            'status',
            'enrolled_at',
            'completed_at',
            'created_at',
        ]);

        $paymentsQuery = DB::table('payments')
            ->join('users', 'users.id', '=', 'payments.student_id')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->whereIn('payments.course_id', $activeCourseIds);

        if ($currencyFilter) {
            $paymentsQuery->whereRaw('UPPER(payments.currency) = ?', [$currencyFilter]);
        }
        if ($dateFrom) {
            $paymentsQuery->whereRaw('COALESCE(payments.paid_at, payments.created_at) >= ?', [$dateFrom->toDateTimeString()]);
        }
        if ($dateTo) {
            $paymentsQuery->whereRaw('COALESCE(payments.paid_at, payments.created_at) <= ?', [$dateTo->toDateTimeString()]);
        }

        $payments = $paymentsQuery
            ->orderByDesc('payments.paid_at')
            ->orderByDesc('payments.created_at')
            ->select([
                'payments.id',
                'payments.student_id',
                'payments.course_id',
                'payments.amount',
                'payments.currency',
                'payments.payment_method',
                'payments.transaction_id',
                'payments.status',
                'payments.paid_at',
                'payments.created_at',
                'users.name as student_name',
                'users.email as student_email',
                'courses.title as course_title',
            ])
            ->get();

        $lessonCountsByCourse = DB::table('lessons')
            ->whereIn('course_id', $activeCourseIds)
            ->select('course_id', DB::raw('COUNT(*) as total_lessons'))
            ->groupBy('course_id')
            ->pluck('total_lessons', 'course_id');

        $enrollmentIds = $enrollments->pluck('id')->all();
        $completedLessonsByEnrollment = empty($enrollmentIds)
            ? collect()
            : DB::table('lesson_progress')
                ->whereIn('enrollment_id', $enrollmentIds)
                ->where('is_completed', true)
                ->select('enrollment_id', DB::raw('COUNT(*) as completed_lessons'))
                ->groupBy('enrollment_id')
                ->pluck('completed_lessons', 'enrollment_id');

        $submissionsQuery = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->whereIn('lessons.course_id', $activeCourseIds);

        if ($dateFrom) {
            $submissionsQuery->whereRaw('COALESCE(submissions.submitted_at, submissions.created_at) >= ?', [$dateFrom->toDateTimeString()]);
        }
        if ($dateTo) {
            $submissionsQuery->whereRaw('COALESCE(submissions.submitted_at, submissions.created_at) <= ?', [$dateTo->toDateTimeString()]);
        }

        $submissions = $submissionsQuery->get([
            'submissions.status',
            'submissions.grade',
            'assessments.max_grade',
            'lessons.course_id',
        ]);

        $reviews = DB::table('course_reviews')
            ->whereIn('course_id', $activeCourseIds)
            ->get(['course_id', 'rating']);

        $succeededPayments = $payments->where('status', 'succeeded');

        $revenueByCurrency = $succeededPayments
            ->groupBy(fn ($p) => strtoupper((string) $p->currency))
            ->map(fn ($group, $currency) => [
                'currency' => $currency,
                'total' => round((float) $group->sum('amount'), 2),
                'count' => $group->count(),
            ])
            ->sortBy('currency')
            ->values();

        $monthlyEarningsMap = [];
        foreach ($succeededPayments as $p) {
            $ts = $p->paid_at ?? $p->created_at;
            if (! $ts) {
                continue;
            }
            $monthKey = Carbon::parse($ts)->format('Y-m');
            $currency = strtoupper((string) $p->currency);
            $key = $monthKey . '|' . $currency;

            if (! isset($monthlyEarningsMap[$key])) {
                $monthlyEarningsMap[$key] = [
                    'month' => $monthKey,
                    'label' => Carbon::parse($ts)->format('M Y'),
                    'currency' => $currency,
                    'total' => 0.0,
                    'payments_count' => 0,
                ];
            }

            $monthlyEarningsMap[$key]['total'] = round($monthlyEarningsMap[$key]['total'] + (float) $p->amount, 2);
            $monthlyEarningsMap[$key]['payments_count']++;
        }

        ksort($monthlyEarningsMap);
        $monthlyEarnings = array_values($monthlyEarningsMap);

        $monthlyEnrollmentsMap = [];
        foreach ($enrollments as $enr) {
            $ts = $enr->enrolled_at ?? $enr->created_at;
            if (! $ts) {
                continue;
            }
            $monthKey = Carbon::parse($ts)->format('Y-m');

            if (! isset($monthlyEnrollmentsMap[$monthKey])) {
                $monthlyEnrollmentsMap[$monthKey] = [
                    'month' => $monthKey,
                    'label' => Carbon::parse($ts)->format('M Y'),
                    'enrollments_count' => 0,
                    'completed_count' => 0,
                ];
            }

            $monthlyEnrollmentsMap[$monthKey]['enrollments_count']++;
            if ($enr->status === 'completed') {
                $monthlyEnrollmentsMap[$monthKey]['completed_count']++;
            }
        }

        ksort($monthlyEnrollmentsMap);
        $monthlyEnrollments = array_values($monthlyEnrollmentsMap);

        $enrollmentProgressPercents = [];
        $progressByCourse = [];
        foreach ($enrollments as $enr) {
            $totalLessons = (int) ($lessonCountsByCourse[$enr->course_id] ?? 0);
            $doneLessons = (int) ($completedLessonsByEnrollment[$enr->id] ?? 0);
            $pct = $totalLessons > 0 ? ($doneLessons / $totalLessons) * 100 : 0.0;
            $enrollmentProgressPercents[] = $pct;
            $progressByCourse[$enr->course_id][] = $pct;
        }

        $allGradePercents = [];
        $gradesByCourse = [];
        foreach ($submissions as $sub) {
            if ($sub->grade !== null && (float) $sub->max_grade > 0) {
                $pct = ((float) $sub->grade / (float) $sub->max_grade) * 100;
                $allGradePercents[] = $pct;
                $gradesByCourse[$sub->course_id][] = $pct;
            }
        }

        $enrollmentsByCourse = $enrollments->groupBy('course_id');
        $succeededPaymentsByCourse = $succeededPayments->groupBy('course_id');
        $reviewsByCourse = $reviews->groupBy('course_id');

        $coursePerformance = $activeCourses->map(function ($course) use (
            $enrollmentsByCourse,
            $succeededPaymentsByCourse,
            $reviewsByCourse,
            $progressByCourse,
            $gradesByCourse
        ) {
            $courseEnr = $enrollmentsByCourse->get($course->id, collect());
            $coursePay = $succeededPaymentsByCourse->get($course->id, collect());
            $courseRev = $reviewsByCourse->get($course->id, collect());
            $courseProg = $progressByCourse[$course->id] ?? [];
            $courseGrades = $gradesByCourse[$course->id] ?? [];

            $enrCount = $courseEnr->count();
            $completedCount = $courseEnr->where('status', 'completed')->count();

            $courseRevenueByCurrency = $coursePay
                ->groupBy(fn ($p) => strtoupper((string) $p->currency))
                ->map(fn ($group, $currency) => [
                    'currency' => $currency,
                    'total' => round((float) $group->sum('amount'), 2),
                    'count' => $group->count(),
                ])
                ->sortBy('currency')
                ->values();

            return [
                'course_id' => (int) $course->id,
                'title' => $course->title,
                'level' => $course->level,
                'price' => (float) $course->price,
                'is_published' => (bool) $course->is_published,
                'students_count' => $courseEnr->pluck('student_id')->unique()->count(),
                'enrollments_count' => $enrCount,
                'completed_count' => $completedCount,
                'completion_rate' => $enrCount > 0 ? round(($completedCount / $enrCount) * 100, 1) : 0.0,
                'average_progress' => count($courseProg) > 0 ? round(array_sum($courseProg) / count($courseProg), 1) : 0.0,
                'average_grade' => count($courseGrades) > 0 ? round(array_sum($courseGrades) / count($courseGrades), 1) : null,
                'average_rating' => $courseRev->count() > 0 ? round((float) $courseRev->avg('rating'), 2) : null,
                'reviews_count' => $courseRev->count(),
                'revenue_by_currency' => $courseRevenueByCurrency,
            ];
        })->values();

        $totalEnrollments = $enrollments->count();
        $completedEnrollments = $enrollments->where('status', 'completed')->count();

        $recentPayments = $payments->take(10)->map(fn ($p) => [
            'id' => (int) $p->id,
            'transaction_id' => $p->transaction_id,
            'student_id' => (int) $p->student_id,
            'student_name' => $p->student_name,
            'student_email' => $p->student_email,
            'course_id' => (int) $p->course_id,
            'course_title' => $p->course_title,
            'amount' => (float) $p->amount,
            'currency' => strtoupper((string) $p->currency),
            'payment_method' => $p->payment_method,
            'status' => $p->status,
            'paid_at' => $p->paid_at,
            'created_at' => $p->created_at,
        ])->values();

        return response()->json([
            'data' => [
                'courses' => $allCourses->map(fn ($c) => [
                    'id' => (int) $c->id,
                    'title' => $c->title,
                ])->values(),
                'overview' => [
                    'total_courses' => $activeCourses->count(),
                    'published_courses' => $activeCourses->where('is_published', true)->count(),
                    'total_students' => $enrollments->pluck('student_id')->unique()->count(),
                    'total_enrollments' => $totalEnrollments,
                    'active_enrollments' => $enrollments->where('status', 'active')->count(),
                    'completed_enrollments' => $completedEnrollments,
                    'completion_rate' => $totalEnrollments > 0
                        ? round(($completedEnrollments / $totalEnrollments) * 100, 1)
                        : 0.0,
                    'average_progress' => count($enrollmentProgressPercents) > 0
                        ? round(array_sum($enrollmentProgressPercents) / count($enrollmentProgressPercents), 1)
                        : 0.0,
                    'average_grade' => count($allGradePercents) > 0
                        ? round(array_sum($allGradePercents) / count($allGradePercents), 1)
                        : null,
                    'average_rating' => $reviews->count() > 0 ? round((float) $reviews->avg('rating'), 2) : null,
                    'reviews_count' => $reviews->count(),
                    'succeeded_payments_count' => $succeededPayments->count(),
                    'pending_payments_count' => $payments->where('status', 'pending')->count(),
                    'failed_payments_count' => $payments->where('status', 'failed')->count(),
                    'refunded_payments_count' => $payments->where('status', 'refunded')->count(),
                ],
                'revenue_by_currency' => $revenueByCurrency,
                'monthly_earnings' => $monthlyEarnings,
                'monthly_enrollments' => $monthlyEnrollments,
                'course_performance' => $coursePerformance,
                'submission_breakdown' => [
                    'in_progress' => $submissions->where('status', 'in_progress')->count(),
                    'submitted' => $submissions->where('status', 'submitted')->count(),
                    'graded' => $submissions->where('status', 'graded')->count(),
                    'returned' => $submissions->where('status', 'returned')->count(),
                ],
                'recent_payments' => $recentPayments,
            ],
        ]);
    }
}