<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StudentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $teacherId = $request->user()->id;

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'course_id' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:active,completed,cancelled'],
            'sort_by' => ['nullable', 'in:enrolled_at,name,progress,average_grade'],
            'sort_dir' => ['nullable', 'in:asc,desc'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $courses = DB::table('courses')
            ->where('teacher_id', $teacherId)
            ->orderBy('title')
            ->get(['id', 'title', 'level', 'is_published']);

        $teacherCourseIds = $courses->pluck('id')->all();

        if (empty($teacherCourseIds)) {
            return response()->json([
                'summary' => [
                    'total_students' => 0,
                    'active_enrollments' => 0,
                    'completed_enrollments' => 0,
                    'average_progress' => 0.0,
                    'courses' => [],
                ],
                'courses' => [],
                'data' => [],
                'meta' => [
                    'current_page' => 1,
                    'last_page' => 1,
                    'per_page' => (int) ($validated['per_page'] ?? 15),
                    'total' => 0,
                ],
            ]);
        }

        $courseFilterId = isset($validated['course_id']) ? (int) $validated['course_id'] : null;
        if ($courseFilterId !== null && ! in_array($courseFilterId, $teacherCourseIds, true)) {
            abort(404, 'Course not found.');
        }

        $activeCourseIds = $courseFilterId !== null ? [$courseFilterId] : $teacherCourseIds;

        $enrollmentsQuery = DB::table('enrollments')
            ->join('users', 'users.id', '=', 'enrollments.student_id')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->whereIn('enrollments.course_id', $activeCourseIds)
            ->where('users.role', 'student');

        if (! empty($validated['status'])) {
            $enrollmentsQuery->where('enrollments.status', $validated['status']);
        }

        if (! empty($validated['search'])) {
            $term = '%' . trim($validated['search']) . '%';
            $enrollmentsQuery->where(function ($q) use ($term) {
                $q->where('users.name', 'like', $term)
                    ->orWhere('users.email', 'like', $term);
            });
        }

        $enrollments = $enrollmentsQuery
            ->select([
                'enrollments.id as enrollment_id',
                'enrollments.student_id',
                'enrollments.course_id',
                'enrollments.status as enrollment_status',
                'enrollments.enrolled_at',
                'enrollments.completed_at',
                'enrollments.created_at as enrollment_created_at',
                'courses.title as course_title',
                'users.name',
                'users.email',
                'users.avatar',
                'users.is_active',
            ])
            ->get();

        $lessonCountsByCourse = DB::table('lessons')
            ->whereIn('course_id', $activeCourseIds)
            ->select('course_id', DB::raw('COUNT(*) as total_lessons'))
            ->groupBy('course_id')
            ->pluck('total_lessons', 'course_id');

        $enrollmentIds = $enrollments->pluck('enrollment_id')->all();

        $completedLessonsByEnrollment = empty($enrollmentIds)
            ? collect()
            : DB::table('lesson_progress')
                ->whereIn('enrollment_id', $enrollmentIds)
                ->where('is_completed', true)
                ->select('enrollment_id', DB::raw('COUNT(*) as completed_lessons'))
                ->groupBy('enrollment_id')
                ->pluck('completed_lessons', 'enrollment_id');

        $studentIds = $enrollments->pluck('student_id')->unique()->values()->all();

        $submissionsByStudent = empty($studentIds)
            ? collect()
            : DB::table('submissions')
                ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
                ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
                ->whereIn('lessons.course_id', $activeCourseIds)
                ->whereIn('submissions.student_id', $studentIds)
                ->select([
                    'submissions.student_id',
                    'submissions.grade',
                    'submissions.status',
                    'assessments.max_grade',
                ])
                ->get()
                ->groupBy('student_id');

        $grouped = $enrollments->groupBy('student_id');
        $allProgressPercents = [];

        $items = $grouped->map(function ($studentEnrollments, $studentId) use (
            $lessonCountsByCourse,
            $completedLessonsByEnrollment,
            $submissionsByStudent,
            &$allProgressPercents
        ) {
            $first = $studentEnrollments->first();
            $totalLessons = 0;
            $completedLessons = 0;
            $courseSummaries = [];

            foreach ($studentEnrollments as $enr) {
                $courseTotal = (int) ($lessonCountsByCourse[$enr->course_id] ?? 0);
                $courseDone = (int) ($completedLessonsByEnrollment[$enr->enrollment_id] ?? 0);
                $courseProgress = $courseTotal > 0 ? round(($courseDone / $courseTotal) * 100, 1) : 0.0;

                $totalLessons += $courseTotal;
                $completedLessons += $courseDone;
                $allProgressPercents[] = $courseProgress;

                $courseSummaries[] = [
                    'enrollment_id' => (int) $enr->enrollment_id,
                    'course_id' => (int) $enr->course_id,
                    'course_title' => $enr->course_title,
                    'status' => $enr->enrollment_status,
                    'progress_percent' => $courseProgress,
                    'enrolled_at' => $enr->enrolled_at ?? $enr->enrollment_created_at,
                ];
            }

            $overallProgress = $totalLessons > 0 ? round(($completedLessons / $totalLessons) * 100, 1) : 0.0;

            $studentSubs = $submissionsByStudent->get($studentId, collect());
            $gradedPercents = [];

            foreach ($studentSubs as $sub) {
                if ($sub->grade !== null && (float) $sub->max_grade > 0) {
                    $gradedPercents[] = ((float) $sub->grade / (float) $sub->max_grade) * 100;
                }
            }

            $averageGrade = count($gradedPercents) > 0
                ? round(array_sum($gradedPercents) / count($gradedPercents), 1)
                : null;

            $lastEnrolledAt = $studentEnrollments
                ->map(fn ($e) => $e->enrolled_at ?? $e->enrollment_created_at)
                ->filter()
                ->sortDesc()
                ->first();

            return [
                'id' => (int) $first->student_id,
                'name' => $first->name,
                'email' => $first->email,
                'avatar' => $first->avatar,
                'is_active' => (bool) $first->is_active,
                'enrolled_courses_count' => $studentEnrollments->count(),
                'completed_courses_count' => $studentEnrollments->where('enrollment_status', 'completed')->count(),
                'completed_lessons_count' => $completedLessons,
                'total_lessons_count' => $totalLessons,
                'progress_percent' => $overallProgress,
                'average_grade' => $averageGrade,
                'submissions_count' => $studentSubs->count(),
                'graded_submissions_count' => count($gradedPercents),
                'last_enrolled_at' => $lastEnrolledAt,
                'courses' => $courseSummaries,
            ];
        })->values();

        $sortBy = $validated['sort_by'] ?? 'enrolled_at';
        $sortDir = $validated['sort_dir'] ?? 'desc';
        $descending = $sortDir === 'desc';

        $sorted = $items->sort(function ($a, $b) use ($sortBy, $descending) {
            if ($sortBy === 'name') {
                $cmp = strcasecmp($a['name'], $b['name']);
                return $descending ? -$cmp : $cmp;
            }

            if ($sortBy === 'progress') {
                $cmp = $a['progress_percent'] <=> $b['progress_percent'];
                return $descending ? -$cmp : $cmp;
            }

            if ($sortBy === 'average_grade') {
                if ($a['average_grade'] === null && $b['average_grade'] === null) {
                    return 0;
                }
                if ($a['average_grade'] === null) {
                    return 1;
                }
                if ($b['average_grade'] === null) {
                    return -1;
                }
                $cmp = $a['average_grade'] <=> $b['average_grade'];
                return $descending ? -$cmp : $cmp;
            }

            $cmp = strcmp((string) ($a['last_enrolled_at'] ?? ''), (string) ($b['last_enrolled_at'] ?? ''));
            return $descending ? -$cmp : $cmp;
        })->values();

        $perPage = (int) ($validated['per_page'] ?? 15);
        $page = (int) ($validated['page'] ?? 1);
        $total = $sorted->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);
        $paginated = $sorted->slice(($page - 1) * $perPage, $perPage)->values();

        $coursesList = $courses->map(fn ($c) => [
            'id' => (int) $c->id,
            'title' => $c->title,
        ])->values();

        return response()->json([
            'summary' => [
                'total_students' => $total,
                'active_enrollments' => $enrollments->where('enrollment_status', 'active')->count(),
                'completed_enrollments' => $enrollments->where('enrollment_status', 'completed')->count(),
                'average_progress' => count($allProgressPercents) > 0
                    ? round(array_sum($allProgressPercents) / count($allProgressPercents), 1)
                    : 0.0,
                'courses' => $coursesList,
            ],
            'courses' => $coursesList,
            'data' => $paginated,
            'meta' => [
                'current_page' => $page,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $total,
            ],
        ]);
    }

    public function show(Request $request, int $studentId): JsonResponse
    {
        $teacherId = $request->user()->id;

        $student = DB::table('users')
            ->where('id', $studentId)
            ->where('role', 'student')
            ->first(['id', 'name', 'email', 'avatar', 'is_active', 'created_at']);

        if (! $student) {
            abort(404, 'Student not found.');
        }

        $enrollments = DB::table('enrollments')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->where('courses.teacher_id', $teacherId)
            ->where('enrollments.student_id', $studentId)
            ->orderByDesc('enrollments.enrolled_at')
            ->select([
                'enrollments.id',
                'enrollments.course_id',
                'enrollments.status',
                'enrollments.enrolled_at',
                'enrollments.completed_at',
                'enrollments.created_at',
                'courses.title as course_title',
                'courses.level as course_level',
                'courses.thumbnail as course_thumbnail',
            ])
            ->get();

        if ($enrollments->isEmpty()) {
            abort(404, 'Student is not enrolled in your courses.');
        }

        $courseIds = $enrollments->pluck('course_id')->unique()->values()->all();
        $enrollmentIds = $enrollments->pluck('id')->all();

        $lessonsByCourse = DB::table('lessons')
            ->whereIn('course_id', $courseIds)
            ->orderBy('position')
            ->get(['id', 'course_id', 'title', 'position', 'duration_seconds'])
            ->groupBy('course_id');

        $progressRows = DB::table('lesson_progress')
            ->whereIn('enrollment_id', $enrollmentIds)
            ->get(['enrollment_id', 'lesson_id', 'watched_seconds', 'is_completed', 'completed_at']);

        $progressMap = [];
        foreach ($progressRows as $row) {
            $progressMap[$row->enrollment_id . ':' . $row->lesson_id] = $row;
        }

        $totalLessonsAll = 0;
        $completedLessonsAll = 0;

        $enrollmentDetails = $enrollments->map(function ($enr) use (
            $lessonsByCourse,
            $progressMap,
            &$totalLessonsAll,
            &$completedLessonsAll
        ) {
            $courseLessons = $lessonsByCourse->get($enr->course_id, collect());
            $completedCount = 0;
            $watchedSeconds = 0;

            $lessonList = $courseLessons->map(function ($lesson) use (
                $enr,
                $progressMap,
                &$completedCount,
                &$watchedSeconds
            ) {
                $prog = $progressMap[$enr->id . ':' . $lesson->id] ?? null;
                $isCompleted = $prog ? (bool) $prog->is_completed : false;
                $watched = $prog ? (int) $prog->watched_seconds : 0;

                if ($isCompleted) {
                    $completedCount++;
                }
                $watchedSeconds += $watched;

                return [
                    'lesson_id' => (int) $lesson->id,
                    'title' => $lesson->title,
                    'position' => (int) $lesson->position,
                    'duration_seconds' => $lesson->duration_seconds !== null ? (int) $lesson->duration_seconds : null,
                    'watched_seconds' => $watched,
                    'is_completed' => $isCompleted,
                    'completed_at' => $prog?->completed_at,
                ];
            })->values();

            $lessonTotal = $courseLessons->count();
            $totalLessonsAll += $lessonTotal;
            $completedLessonsAll += $completedCount;

            return [
                'id' => (int) $enr->id,
                'course_id' => (int) $enr->course_id,
                'course_title' => $enr->course_title,
                'course_level' => $enr->course_level,
                'course_thumbnail' => $enr->course_thumbnail,
                'status' => $enr->status,
                'enrolled_at' => $enr->enrolled_at ?? $enr->created_at,
                'completed_at' => $enr->completed_at,
                'completed_lessons_count' => $completedCount,
                'total_lessons_count' => $lessonTotal,
                'progress_percent' => $lessonTotal > 0 ? round(($completedCount / $lessonTotal) * 100, 1) : 0.0,
                'watched_seconds' => $watchedSeconds,
                'lessons' => $lessonList,
            ];
        })->values();

        $submissions = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->join('courses', 'courses.id', '=', 'lessons.course_id')
            ->where('courses.teacher_id', $teacherId)
            ->where('submissions.student_id', $studentId)
            ->orderByDesc('submissions.submitted_at')
            ->orderByDesc('submissions.created_at')
            ->select([
                'submissions.id',
                'submissions.assessment_id',
                'submissions.status',
                'submissions.grade',
                'submissions.ai_suggested_grade',
                'submissions.feedback',
                'submissions.ai_feedback',
                'submissions.submitted_at',
                'submissions.graded_at',
                'submissions.created_at',
                'assessments.title as assessment_title',
                'assessments.type as assessment_type',
                'assessments.max_grade',
                'lessons.id as lesson_id',
                'lessons.title as lesson_title',
                'courses.id as course_id',
                'courses.title as course_title',
            ])
            ->get();

        $gradedPercents = [];
        $submissionList = $submissions->map(function ($sub) use (&$gradedPercents) {
            $grade = $sub->grade !== null ? (float) $sub->grade : null;
            $maxGrade = (float) $sub->max_grade;
            $gradePercent = ($grade !== null && $maxGrade > 0)
                ? round(($grade / $maxGrade) * 100, 1)
                : null;

            if ($gradePercent !== null) {
                $gradedPercents[] = $gradePercent;
            }

            return [
                'id' => (int) $sub->id,
                'assessment_id' => (int) $sub->assessment_id,
                'assessment_title' => $sub->assessment_title,
                'assessment_type' => $sub->assessment_type,
                'lesson_id' => (int) $sub->lesson_id,
                'lesson_title' => $sub->lesson_title,
                'course_id' => (int) $sub->course_id,
                'course_title' => $sub->course_title,
                'status' => $sub->status,
                'grade' => $grade,
                'max_grade' => $maxGrade,
                'grade_percent' => $gradePercent,
                'ai_suggested_grade' => $sub->ai_suggested_grade !== null ? (float) $sub->ai_suggested_grade : null,
                'feedback' => $sub->feedback,
                'ai_feedback' => $sub->ai_feedback,
                'submitted_at' => $sub->submitted_at ?? $sub->created_at,
                'graded_at' => $sub->graded_at,
            ];
        })->values();

        $payments = DB::table('payments')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->where('courses.teacher_id', $teacherId)
            ->where('payments.student_id', $studentId)
            ->orderByDesc('payments.paid_at')
            ->orderByDesc('payments.created_at')
            ->select([
                'payments.id',
                'payments.course_id',
                'courses.title as course_title',
                'payments.amount',
                'payments.currency',
                'payments.payment_method',
                'payments.transaction_id',
                'payments.status',
                'payments.paid_at',
                'payments.created_at',
            ])
            ->get()
            ->map(fn ($p) => [
                'id' => (int) $p->id,
                'course_id' => (int) $p->course_id,
                'course_title' => $p->course_title,
                'amount' => (float) $p->amount,
                'currency' => strtoupper((string) $p->currency),
                'payment_method' => $p->payment_method,
                'transaction_id' => $p->transaction_id,
                'status' => $p->status,
                'paid_at' => $p->paid_at,
                'created_at' => $p->created_at,
            ])
            ->values();

        return response()->json([
            'data' => [
                'id' => (int) $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'avatar' => $student->avatar,
                'is_active' => (bool) $student->is_active,
                'created_at' => $student->created_at,
                'stats' => [
                    'enrolled_courses_count' => $enrollments->count(),
                    'completed_courses_count' => $enrollments->where('status', 'completed')->count(),
                    'completed_lessons_count' => $completedLessonsAll,
                    'total_lessons_count' => $totalLessonsAll,
                    'overall_progress_percent' => $totalLessonsAll > 0
                        ? round(($completedLessonsAll / $totalLessonsAll) * 100, 1)
                        : 0.0,
                    'average_grade' => count($gradedPercents) > 0
                        ? round(array_sum($gradedPercents) / count($gradedPercents), 1)
                        : null,
                    'submissions_count' => $submissionList->count(),
                    'graded_submissions_count' => count($gradedPercents),
                    'pending_grading_count' => $submissions->where('status', 'submitted')->count(),
                ],
                'enrollments' => $enrollmentDetails,
                'submissions' => $submissionList,
                'payments' => $payments,
            ],
        ]);
    }
}