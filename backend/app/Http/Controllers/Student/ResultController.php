<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResultController extends Controller
{
    private const APPROVED_STATUSES = ['graded', 'returned'];

    public function index(Request $request): JsonResponse
    {
        $studentId = $request->user()->id;

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'course_id' => ['nullable', 'integer'],
            'type' => ['nullable', 'in:quiz,assignment'],
            'status' => ['nullable', 'in:submitted,graded,returned'],
            'sort_by' => ['nullable', 'in:graded_at,submitted_at,grade_percent,title'],
            'sort_dir' => ['nullable', 'in:asc,desc'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $enrolledCourses = DB::table('enrollments')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->where('enrollments.student_id', $studentId)
            ->orderBy('courses.title')
            ->select(['courses.id', 'courses.title'])
            ->distinct()
            ->get();

        $query = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->join('courses', 'courses.id', '=', 'lessons.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->where('submissions.student_id', $studentId)
            ->where('submissions.status', '!=', 'in_progress');

        if (! empty($validated['course_id'])) {
            $query->where('courses.id', (int) $validated['course_id']);
        }

        if (! empty($validated['type'])) {
            $query->where('assessments.type', $validated['type']);
        }

        if (! empty($validated['status'])) {
            $query->where('submissions.status', $validated['status']);
        }

        if (! empty($validated['search'])) {
            $term = '%' . trim($validated['search']) . '%';
            $query->where(function ($q) use ($term) {
                $q->where('assessments.title', 'like', $term)
                    ->orWhere('courses.title', 'like', $term)
                    ->orWhere('lessons.title', 'like', $term);
            });
        }

        $rows = $query
            ->select([
                'submissions.id',
                'submissions.assessment_id',
                'submissions.grade',
                'submissions.feedback',
                'submissions.status',
                'submissions.submitted_at',
                'submissions.graded_at',
                'submissions.created_at',
                'assessments.title as assessment_title',
                'assessments.type as assessment_type',
                'assessments.difficulty',
                'assessments.max_grade',
                'assessments.passing_score',
                'lessons.id as lesson_id',
                'lessons.title as lesson_title',
                'courses.id as course_id',
                'courses.title as course_title',
                'teachers.name as teacher_name',
            ])
            ->get();

        $gradedPercents = [];
        $passedCount = 0;
        $pendingCount = 0;

        $items = $rows->map(function ($row) use (&$gradedPercents, &$passedCount, &$pendingCount) {
            $isApproved = in_array($row->status, self::APPROVED_STATUSES, true);
            $maxGrade = (float) $row->max_grade;
            $grade = ($isApproved && $row->grade !== null) ? (float) $row->grade : null;
            $gradePercent = ($grade !== null && $maxGrade > 0)
                ? round(($grade / $maxGrade) * 100, 1)
                : null;

            $passingScore = $row->passing_score !== null ? (float) $row->passing_score : null;
            $passed = null;

            if ($gradePercent !== null) {
                $gradedPercents[] = $gradePercent;
                if ($passingScore !== null) {
                    $passed = $gradePercent >= $passingScore;
                    if ($passed) {
                        $passedCount++;
                    }
                }
            }

            if ($row->status === 'submitted') {
                $pendingCount++;
            }

            return [
                'id' => (int) $row->id,
                'assessment_id' => (int) $row->assessment_id,
                'assessment_title' => $row->assessment_title,
                'assessment_type' => $row->assessment_type,
                'difficulty' => $row->difficulty,
                'course_id' => (int) $row->course_id,
                'course_title' => $row->course_title,
                'lesson_id' => (int) $row->lesson_id,
                'lesson_title' => $row->lesson_title,
                'teacher_name' => $row->teacher_name,
                'status' => $row->status,
                'grade' => $grade,
                'max_grade' => $maxGrade,
                'grade_percent' => $gradePercent,
                'passing_score' => $passingScore,
                'passed' => $passed,
                'feedback' => $isApproved ? $row->feedback : null,
                'submitted_at' => $row->submitted_at ?? $row->created_at,
                'graded_at' => $isApproved ? $row->graded_at : null,
            ];
        })->values();

        $sortBy = $validated['sort_by'] ?? 'graded_at';
        $sortDir = $validated['sort_dir'] ?? 'desc';
        $descending = $sortDir === 'desc';

        $sorted = $items->sort(function ($a, $b) use ($sortBy, $descending) {
            if ($sortBy === 'title') {
                $cmp = strcasecmp($a['assessment_title'], $b['assessment_title']);
                return $descending ? -$cmp : $cmp;
            }

            if ($sortBy === 'grade_percent') {
                if ($a['grade_percent'] === null && $b['grade_percent'] === null) {
                    return 0;
                }
                if ($a['grade_percent'] === null) {
                    return 1;
                }
                if ($b['grade_percent'] === null) {
                    return -1;
                }
                $cmp = $a['grade_percent'] <=> $b['grade_percent'];
                return $descending ? -$cmp : $cmp;
            }

            if ($sortBy === 'submitted_at') {
                $cmp = strcmp((string) ($a['submitted_at'] ?? ''), (string) ($b['submitted_at'] ?? ''));
                return $descending ? -$cmp : $cmp;
            }

            $aDate = $a['graded_at'] ?? $a['submitted_at'] ?? '';
            $bDate = $b['graded_at'] ?? $b['submitted_at'] ?? '';
            $cmp = strcmp((string) $aDate, (string) $bDate);
            return $descending ? -$cmp : $cmp;
        })->values();

        $perPage = (int) ($validated['per_page'] ?? 15);
        $page = (int) ($validated['page'] ?? 1);
        $total = $sorted->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);
        $paginated = $sorted->slice(($page - 1) * $perPage, $perPage)->values();

        $coursesList = $enrolledCourses->map(fn ($c) => [
            'id' => (int) $c->id,
            'title' => $c->title,
        ])->values();

        $summary = [
            'total_submissions' => $total,
            'graded_count' => count($gradedPercents),
            'pending_count' => $pendingCount,
            'passed_count' => $passedCount,
            'average_grade' => count($gradedPercents) > 0
                ? round(array_sum($gradedPercents) / count($gradedPercents), 1)
                : null,
            'highest_grade' => count($gradedPercents) > 0
                ? round(max($gradedPercents), 1)
                : null,
            'courses' => $coursesList,
        ];

        return response()->json([
            'summary' => $summary,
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

    public function show(Request $request, int $submissionId): JsonResponse
    {
        $studentId = $request->user()->id;

        $row = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->join('courses', 'courses.id', '=', 'lessons.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->where('submissions.id', $submissionId)
            ->where('submissions.student_id', $studentId)
            ->select([
                'submissions.id',
                'submissions.assessment_id',
                'submissions.content',
                'submissions.file_path',
                'submissions.answers',
                'submissions.grade',
                'submissions.feedback',
                'submissions.status',
                'submissions.started_at',
                'submissions.submitted_at',
                'submissions.graded_at',
                'submissions.created_at',
                'assessments.title as assessment_title',
                'assessments.description as assessment_description',
                'assessments.type as assessment_type',
                'assessments.difficulty',
                'assessments.max_grade',
                'assessments.passing_score',
                'assessments.due_date',
                'lessons.id as lesson_id',
                'lessons.title as lesson_title',
                'courses.id as course_id',
                'courses.title as course_title',
                'teachers.name as teacher_name',
                'teachers.avatar as teacher_avatar',
            ])
            ->first();

        if (! $row) {
            abort(404, 'Submission result not found.');
        }

        $isApproved = in_array($row->status, self::APPROVED_STATUSES, true);
        $maxGrade = (float) $row->max_grade;
        $grade = ($isApproved && $row->grade !== null) ? (float) $row->grade : null;
        $gradePercent = ($grade !== null && $maxGrade > 0)
            ? round(($grade / $maxGrade) * 100, 1)
            : null;
        $passingScore = $row->passing_score !== null ? (float) $row->passing_score : null;

        return response()->json([
            'data' => [
                'id' => (int) $row->id,
                'assessment_id' => (int) $row->assessment_id,
                'assessment_title' => $row->assessment_title,
                'assessment_description' => $row->assessment_description,
                'assessment_type' => $row->assessment_type,
                'difficulty' => $row->difficulty,
                'due_date' => $row->due_date,
                'course_id' => (int) $row->course_id,
                'course_title' => $row->course_title,
                'lesson_id' => (int) $row->lesson_id,
                'lesson_title' => $row->lesson_title,
                'teacher' => [
                    'name' => $row->teacher_name,
                    'avatar' => $row->teacher_avatar,
                ],
                'status' => $row->status,
                'grade' => $grade,
                'max_grade' => $maxGrade,
                'grade_percent' => $gradePercent,
                'passing_score' => $passingScore,
                'passed' => ($gradePercent !== null && $passingScore !== null)
                    ? $gradePercent >= $passingScore
                    : null,
                'feedback' => $isApproved ? $row->feedback : null,
                'content' => $row->content,
                'file_path' => $row->file_path,
                'answers' => $row->answers ? json_decode($row->answers, true) : null,
                'started_at' => $row->started_at,
                'submitted_at' => $row->submitted_at ?? $row->created_at,
                'graded_at' => $isApproved ? $row->graded_at : null,
            ],
        ]);
    }
}