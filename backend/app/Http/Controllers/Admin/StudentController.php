<?php

namespace App\Http\Controllers\Admin;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListStudentsRequest;
use App\Http\Requests\Admin\UpdateStudentStatusRequest;
use App\Http\Resources\Admin\StudentDetailResource;
use App\Http\Resources\Admin\StudentResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class StudentController extends Controller
{
    public function index(ListStudentsRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $newPeriodDays = 30;
        $newThreshold = now()->subDays($newPeriodDays);

        $summaryRow = DB::table('users')
            ->where('role', 'student')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active')
            ->selectRaw('SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive')
            ->selectRaw('SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as new_count', [$newThreshold])
            ->first();

        $enrollmentsSub = DB::table('enrollments')
            ->select('student_id')
            ->selectRaw('COUNT(*) as enrolled_courses_count')
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses_count")
            ->groupBy('student_id');

        $gradesSub = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->whereNotNull('submissions.grade')
            ->where('assessments.max_grade', '>', 0)
            ->select('submissions.student_id')
            ->selectRaw('AVG((submissions.grade / assessments.max_grade) * 100) as average_grade')
            ->groupBy('submissions.student_id');

        $query = User::query()
            ->where('users.role', 'student')
            ->leftJoinSub($enrollmentsSub, 'enr', function ($join) {
                $join->on('enr.student_id', '=', 'users.id');
            })
            ->leftJoinSub($gradesSub, 'grd', function ($join) {
                $join->on('grd.student_id', '=', 'users.id');
            })
            ->select([
                'users.id',
                'users.name',
                'users.email',
                'users.avatar',
                'users.is_active',
                'users.created_at',
                DB::raw('COALESCE(enr.enrolled_courses_count, 0) as enrolled_courses_count'),
                DB::raw('COALESCE(enr.completed_courses_count, 0) as completed_courses_count'),
                'grd.average_grade',
            ]);

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where(function ($q) use ($search) {
                $q->where('users.name', 'like', "%{$search}%")
                    ->orWhere('users.email', 'like', "%{$search}%");
            });
        }

        if (! empty($validated['status'])) {
            $query->where('users.is_active', $validated['status'] === 'active');
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate('users.created_at', '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate('users.created_at', '<=', $validated['date_to']);
        }

        $sortBy = $validated['sort_by'] ?? 'created_at';
        $sortDir = $validated['sort_dir'] ?? 'desc';

        $sortMap = [
            'name' => 'users.name',
            'email' => 'users.email',
            'created_at' => 'users.created_at',
            'is_active' => 'users.is_active',
            'enrolled_courses_count' => 'enrolled_courses_count',
            'completed_courses_count' => 'completed_courses_count',
            'average_grade' => 'grd.average_grade',
        ];

        $query->orderBy($sortMap[$sortBy], $sortDir);

        $perPage = (int) ($validated['per_page'] ?? 15);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'summary' => [
                'total' => (int) ($summaryRow->total ?? 0),
                'active' => (int) ($summaryRow->active ?? 0),
                'inactive' => (int) ($summaryRow->inactive ?? 0),
                'new' => (int) ($summaryRow->new_count ?? 0),
                'new_period_days' => $newPeriodDays,
            ],
            'data' => StudentResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $student = User::query()
            ->where('role', 'student')
            ->find($id);

        if (! $student) {
            return response()->json(['message' => 'Student not found.'], 404);
        }

        $lessonCountsSub = DB::table('lessons')
            ->select('course_id')
            ->selectRaw('COUNT(*) as total_lessons')
            ->groupBy('course_id');

        $completedLessonsSub = DB::table('lesson_progress')
            ->where('is_completed', true)
            ->select('enrollment_id')
            ->selectRaw('COUNT(*) as completed_lessons')
            ->groupBy('enrollment_id');

        $courses = DB::table('enrollments')
            ->join('courses', 'courses.id', '=', 'enrollments.course_id')
            ->leftJoinSub($lessonCountsSub, 'lc', function ($join) {
                $join->on('lc.course_id', '=', 'courses.id');
            })
            ->leftJoinSub($completedLessonsSub, 'cl', function ($join) {
                $join->on('cl.enrollment_id', '=', 'enrollments.id');
            })
            ->where('enrollments.student_id', $student->id)
            ->orderByDesc('enrollments.enrolled_at')
            ->select([
                'enrollments.id as enrollment_id',
                'courses.id as course_id',
                'courses.title',
                'courses.level',
                'enrollments.status',
                'enrollments.enrolled_at',
                'enrollments.completed_at',
                DB::raw('COALESCE(lc.total_lessons, 0) as total_lessons'),
                DB::raw('COALESCE(cl.completed_lessons, 0) as completed_lessons'),
            ])
            ->get()
            ->map(function ($row) {
                $total = (int) $row->total_lessons;
                $completed = (int) $row->completed_lessons;
                $progress = $total > 0 ? round(($completed / $total) * 100, 2) : 0.0;

                return [
                    'enrollment_id' => (int) $row->enrollment_id,
                    'course_id' => (int) $row->course_id,
                    'title' => $row->title,
                    'level' => $row->level,
                    'status' => $row->status,
                    'total_lessons' => $total,
                    'completed_lessons' => $completed,
                    'progress_percentage' => $progress,
                    'enrolled_at' => $row->enrolled_at,
                    'completed_at' => $row->completed_at,
                ];
            })
            ->values();

        $assessments = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->join('lessons', 'lessons.id', '=', 'assessments.lesson_id')
            ->join('courses', 'courses.id', '=', 'lessons.course_id')
            ->where('submissions.student_id', $student->id)
            ->orderByDesc('submissions.submitted_at')
            ->select([
                'submissions.id as submission_id',
                'assessments.id as assessment_id',
                'assessments.title',
                'assessments.type',
                'courses.id as course_id',
                'courses.title as course_title',
                'submissions.grade',
                'assessments.max_grade',
                'submissions.status',
                'submissions.submitted_at',
                'submissions.graded_at',
            ])
            ->get()
            ->map(function ($row) {
                $hasValidGrade = $row->grade !== null && (float) $row->max_grade > 0;
                $percentage = $hasValidGrade
                    ? round(((float) $row->grade / (float) $row->max_grade) * 100, 2)
                    : null;

                return [
                    'submission_id' => (int) $row->submission_id,
                    'assessment_id' => (int) $row->assessment_id,
                    'title' => $row->title,
                    'type' => $row->type,
                    'course_id' => (int) $row->course_id,
                    'course_title' => $row->course_title,
                    'grade' => $row->grade !== null ? (float) $row->grade : null,
                    'max_grade' => (float) $row->max_grade,
                    'percentage' => $percentage,
                    'status' => $row->status,
                    'submitted_at' => $row->submitted_at,
                    'graded_at' => $row->graded_at,
                ];
            })
            ->values();

        $validPercentages = $assessments->pluck('percentage')->filter(fn ($v) => $v !== null);
        $averageGrade = $validPercentages->isNotEmpty()
            ? round((float) $validPercentages->avg(), 2)
            : null;

        $payments = DB::table('payments')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->where('payments.student_id', $student->id)
            ->orderByDesc('payments.created_at')
            ->select([
                'payments.id',
                'payments.transaction_id',
                'courses.id as course_id',
                'courses.title as course_title',
                'payments.amount',
                'payments.currency',
                'payments.payment_method',
                'payments.status',
                'payments.paid_at',
                'payments.created_at',
            ])
            ->get()
            ->map(function ($row) {
                return [
                    'id' => (int) $row->id,
                    'transaction_id' => $row->transaction_id,
                    'course_id' => (int) $row->course_id,
                    'course_title' => $row->course_title,
                    'amount' => number_format((float) $row->amount, 2, '.', ''),
                    'currency' => $row->currency,
                    'payment_method' => $row->payment_method,
                    'status' => $row->status,
                    'paid_at' => $row->paid_at,
                    'created_at' => $row->created_at,
                ];
            })
            ->values();

        $detail = new StudentDetailResource([
            'student' => $student,
            'stats' => [
                'enrolled_courses_count' => $courses->count(),
                'completed_courses_count' => $courses->where('status', 'completed')->count(),
                'average_grade' => $averageGrade,
            ],
            'courses' => $courses,
            'assessments' => $assessments,
            'payments' => $payments,
        ]);

        return response()->json([
            'data' => $detail,
        ]);
    }

    public function updateStatus(UpdateStudentStatusRequest $request, int $id): JsonResponse
    {
        $student = User::query()
            ->where('role', 'student')
            ->find($id);

        if (! $student) {
            return response()->json(['message' => 'Student not found.'], 404);
        }

        $student->is_active = (bool) $request->validated()['is_active'];
        $student->save();

        $enrollmentsCounts = DB::table('enrollments')
            ->where('student_id', $student->id)
            ->selectRaw('COUNT(*) as enrolled_courses_count')
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_courses_count")
            ->first();

        $averageGrade = DB::table('submissions')
            ->join('assessments', 'assessments.id', '=', 'submissions.assessment_id')
            ->where('submissions.student_id', $student->id)
            ->whereNotNull('submissions.grade')
            ->where('assessments.max_grade', '>', 0)
            ->selectRaw('AVG((submissions.grade / assessments.max_grade) * 100) as average_grade')
            ->value('average_grade');

        $student->enrolled_courses_count = (int) ($enrollmentsCounts->enrolled_courses_count ?? 0);
        $student->completed_courses_count = (int) ($enrollmentsCounts->completed_courses_count ?? 0);
        $student->average_grade = $averageGrade;

        return response()->json([
            'data' => new StudentResource($student),
        ]);
    }
}