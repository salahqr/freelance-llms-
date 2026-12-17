<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProgressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $studentId = $request->user()->id;

        $validated = $request->validate([
            'course_id' => ['nullable', 'integer'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);

        $allEnrollments = DB::table('enrollments')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->where('enrollments.student_id', $studentId)
            ->where('enrollments.status', '!=', 'cancelled')
            ->orderByDesc('enrollments.enrolled_at')
            ->select([
                'enrollments.id as enrollment_id',
                'enrollments.course_id',
                'enrollments.status',
                'enrollments.enrolled_at',
                'enrollments.completed_at',
                'enrollments.created_at',
                'courses.title as course_title',
                'courses.level as course_level',
                'courses.thumbnail as course_thumbnail',
                'teachers.name as teacher_name',
            ])
            ->get();

        $enrolledCourseIds = $allEnrollments->pluck('course_id')->unique()->values()->all();
        $courseFilterId = isset($validated['course_id']) ? (int) $validated['course_id'] : null;

        if ($courseFilterId !== null && ! in_array($courseFilterId, $enrolledCourseIds, true)) {
            abort(404, 'Enrollment not found for this course.');
        }

        $activeEnrollments = $courseFilterId !== null
            ? $allEnrollments->where('course_id', $courseFilterId)->values()
            : $allEnrollments;

        $activeCourseIds = $activeEnrollments->pluck('course_id')->all();
        $enrollmentIds = $activeEnrollments->pluck('enrollment_id')->all();

        $dateFrom = ! empty($validated['date_from']) ? Carbon::parse($validated['date_from'])->startOfDay() : null;
        $dateTo = ! empty($validated['date_to']) ? Carbon::parse($validated['date_to'])->endOfDay() : null;

        if (empty($activeCourseIds)) {
            return response()->json([
                'data' => [
                    'courses' => [],
                    'overview' => [
                        'enrolled_courses_count' => 0,
                        'active_courses_count' => 0,
                        'completed_courses_count' => 0,
                        'total_lessons_count' => 0,
                        'completed_lessons_count' => 0,
                        'overall_progress_percent' => 0.0,
                        'total_watched_seconds' => 0,
                        'average_grade' => null,
                        'graded_assessments_count' => 0,
                        'total_assessments_count' => 0,
                    ],
                    'monthly_activity' => [],
                    'grade_trend' => [],
                    'submission_breakdown' => [
                        'in_progress' => 0,
                        'submitted' => 0,
                        'graded' => 0,
                        'returned' => 0,
                    ],
                    'course_progress' => [],
                ],
            ]);
        }

        $lessonsByCourse = DB::table('lessons')
            ->whereIn('course_id', $activeCourseIds)
            ->where('is_published', true)
            ->orderBy('position')
            ->get(['id', 'course_id', 'title', 'position', 'duration_seconds'])
            ->groupBy('course_id');

        $progressRows = DB::table('lesson_progress')
            ->whereIn('enrollment_id', $enrollmentIds)
            ->get(['enrollment_id', 'lesson_id', 'watched_seconds', 'is_completed', 'completed_at', 'updated_at']);

        $progressMap = [];
        foreach ($progressRows as $row) {
            $progressMap[$row->enrollment_id . ':' . $row->lesson_id] = $row;
        }

        $submissionsQuery = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->join('courses', 'courses.id', '=', 'lessons.course_id')
            ->where('submissions.student_id', $studentId)
            ->whereIn('lessons.course_id', $activeCourseIds);

        if ($dateFrom) {
            $submissionsQuery->whereRaw('COALESCE(submissions.submitted_at, submissions.created_at) >= ?', [$dateFrom->toDateTimeString()]);
        }
        if ($dateTo) {
            $submissionsQuery->whereRaw('COALESCE(submissions.submitted_at, submissions.created_at) <= ?', [$dateTo->toDateTimeString()]);
        }

        $submissions = $submissionsQuery
            ->orderBy('submissions.graded_at')
            ->orderBy('submissions.submitted_at')
            ->select([
                'submissions.id',
                'submissions.status',
                'submissions.grade',
                'submissions.submitted_at',
                'submissions.graded_at',
                'submissions.created_at',
                'assessments.title as assessment_title',
                'assessments.type as assessment_type',
                'assessments.max_grade',
                'lessons.course_id',
                'courses.title as course_title',
            ])
            ->get();

        $totalAssessmentsCount = DB::table('assessments')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->whereIn('lessons.course_id', $activeCourseIds)
            ->where('assessments.is_published', true)
            ->count();

        $totalLessonsAll = 0;
        $completedLessonsAll = 0;
        $totalWatchedSeconds = 0;
        $monthlyActivityMap = [];

        $gradesByCourse = [];
        $allGradePercents = [];
        $gradeTrend = [];

        foreach ($submissions as $sub) {
            $isApproved = in_array($sub->status, ['graded', 'returned'], true);
            if ($isApproved && $sub->grade !== null && (float) $sub->max_grade > 0) {
                $pct = round(((float) $sub->grade / (float) $sub->max_grade) * 100, 1);
                $allGradePercents[] = $pct;
                $gradesByCourse[$sub->course_id][] = $pct;

                $ts = $sub->graded_at ?? $sub->submitted_at ?? $sub->created_at;
                $gradeTrend[] = [
                    'submission_id' => (int) $sub->id,
                    'label' => $ts ? Carbon::parse($ts)->format('M d') : $sub->assessment_title,
                    'assessment_title' => $sub->assessment_title,
                    'assessment_type' => $sub->assessment_type,
                    'course_title' => $sub->course_title,
                    'grade_percent' => $pct,
                    'graded_at' => $ts,
                ];
            }
        }

        foreach ($progressRows as $prog) {
            if (! $prog->is_completed) {
                continue;
            }
            $ts = $prog->completed_at ?? $prog->updated_at;
            if (! $ts) {
                continue;
            }
            $parsed = Carbon::parse($ts);
            if ($dateFrom && $parsed->lt($dateFrom)) {
                continue;
            }
            if ($dateTo && $parsed->gt($dateTo)) {
                continue;
            }
            $monthKey = $parsed->format('Y-m');
            if (! isset($monthlyActivityMap[$monthKey])) {
                $monthlyActivityMap[$monthKey] = [
                    'month' => $monthKey,
                    'label' => $parsed->format('M Y'),
                    'completed_lessons' => 0,
                    'submissions_count' => 0,
                ];
            }
            $monthlyActivityMap[$monthKey]['completed_lessons']++;
        }

        foreach ($submissions as $sub) {
            if ($sub->status === 'in_progress') {
                continue;
            }
            $ts = $sub->submitted_at ?? $sub->created_at;
            if (! $ts) {
                continue;
            }
            $parsed = Carbon::parse($ts);
            $monthKey = $parsed->format('Y-m');
            if (! isset($monthlyActivityMap[$monthKey])) {
                $monthlyActivityMap[$monthKey] = [
                    'month' => $monthKey,
                    'label' => $parsed->format('M Y'),
                    'completed_lessons' => 0,
                    'submissions_count' => 0,
                ];
            }
            $monthlyActivityMap[$monthKey]['submissions_count']++;
        }

        ksort($monthlyActivityMap);
        $monthlyActivity = array_values($monthlyActivityMap);

        $courseProgress = $activeEnrollments->map(function ($enr) use (
            $lessonsByCourse,
            $progressMap,
            $gradesByCourse,
            &$totalLessonsAll,
            &$completedLessonsAll,
            &$totalWatchedSeconds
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
                $prog = $progressMap[$enr->enrollment_id . ':' . $lesson->id] ?? null;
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
            $totalWatchedSeconds += $watchedSeconds;

            $courseGrades = $gradesByCourse[$enr->course_id] ?? [];

            return [
                'enrollment_id' => (int) $enr->enrollment_id,
                'course_id' => (int) $enr->course_id,
                'course_title' => $enr->course_title,
                'course_level' => $enr->course_level,
                'course_thumbnail' => $enr->course_thumbnail,
                'teacher_name' => $enr->teacher_name,
                'status' => $enr->status,
                'enrolled_at' => $enr->enrolled_at ?? $enr->created_at,
                'completed_at' => $enr->completed_at,
                'completed_lessons_count' => $completedCount,
                'total_lessons_count' => $lessonTotal,
                'progress_percent' => $lessonTotal > 0 ? round(($completedCount / $lessonTotal) * 100, 1) : 0.0,
                'watched_seconds' => $watchedSeconds,
                'average_grade' => count($courseGrades) > 0
                    ? round(array_sum($courseGrades) / count($courseGrades), 1)
                    : null,
                'lessons' => $lessonList,
            ];
        })->values();

        return response()->json([
            'data' => [
                'courses' => $allEnrollments->map(fn ($e) => [
                    'id' => (int) $e->course_id,
                    'title' => $e->course_title,
                ])->values(),
                'overview' => [
                    'enrolled_courses_count' => $activeEnrollments->count(),
                    'active_courses_count' => $activeEnrollments->where('status', 'active')->count(),
                    'completed_courses_count' => $activeEnrollments->where('status', 'completed')->count(),
                    'total_lessons_count' => $totalLessonsAll,
                    'completed_lessons_count' => $completedLessonsAll,
                    'overall_progress_percent' => $totalLessonsAll > 0
                        ? round(($completedLessonsAll / $totalLessonsAll) * 100, 1)
                        : 0.0,
                    'total_watched_seconds' => $totalWatchedSeconds,
                    'average_grade' => count($allGradePercents) > 0
                        ? round(array_sum($allGradePercents) / count($allGradePercents), 1)
                        : null,
                    'graded_assessments_count' => count($allGradePercents),
                    'total_assessments_count' => $totalAssessmentsCount,
                ],
                'monthly_activity' => $monthlyActivity,
                'grade_trend' => $gradeTrend,
                'submission_breakdown' => [
                    'in_progress' => $submissions->where('status', 'in_progress')->count(),
                    'submitted' => $submissions->where('status', 'submitted')->count(),
                    'graded' => $submissions->where('status', 'graded')->count(),
                    'returned' => $submissions->where('status', 'returned')->count(),
                ],
                'course_progress' => $courseProgress,
            ],
        ]);
    }
}