<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\InstructorApprovalRequest;
use App\Http\Requests\Admin\InstructorIndexRequest;
use App\Http\Requests\Admin\InstructorStatusRequest;
use App\Http\Resources\Admin\InstructorDetailResource;
use App\Http\Resources\Admin\InstructorResource;
use App\Models\Enrollment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class InstructorController extends Controller
{
    public function index(InstructorIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        // Global totals are calculated before applying any list filters or pagination.
        $statistics = User::query()->where('role', 'teacher')->selectRaw(<<<'SQL'
            COUNT(*) as total,
            SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
            SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN approval_status = 'rejected' THEN 1 ELSE 0 END) as rejected,
            SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive
            SQL)->first();

        $query = User::query()->where('role', 'teacher')
            ->withCount(['courses', 'instructorReviewsReceived'])
            ->withAvg('instructorReviewsReceived', 'rating')
            ->addSelect([
                'enrollments_count' => Enrollment::query()->selectRaw('COUNT(*)')
                    ->join('courses', 'courses.id', '=', 'enrollments.course_id')
                    ->whereColumn('courses.teacher_id', 'users.id'),
                'students_count' => Enrollment::query()->selectRaw('COUNT(DISTINCT enrollments.student_id)')
                    ->join('courses', 'courses.id', '=', 'enrollments.course_id')
                    ->whereColumn('courses.teacher_id', 'users.id'),
            ]);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(fn ($builder) => $builder
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->orWhere('specialization', 'like', "%{$search}%"));
        }
        if (! empty($filters['approval_status'])) {
            $query->where('approval_status', $filters['approval_status']);
        }
        if (array_key_exists('is_active', $filters)) {
            $query->where('is_active', (bool) $filters['is_active']);
        }

        $sortBy = $filters['sort_by'] ?? 'created_at';
        $direction = $filters['sort_direction'] ?? 'desc';
        if ($sortBy === 'rating') {
            $query->orderByRaw('instructor_reviews_received_avg_rating IS NULL ASC')
                ->orderBy('instructor_reviews_received_avg_rating', $direction);
        } else {
            $query->orderBy('created_at', $direction);
        }

        $instructors = $query->paginate($filters['per_page'] ?? 10);

        return response()->json([
            'success' => true,
            'statistics' => $statistics,
            'approval_chart' => [
                'approved' => (int) $statistics->approved,
                'pending' => (int) $statistics->pending,
                'rejected' => (int) $statistics->rejected,
            ],
            'activation_chart' => [
                'active' => (int) $statistics->active,
                'inactive' => (int) $statistics->inactive,
            ],
            'data' => InstructorResource::collection($instructors->getCollection())->resolve(),
            'pagination' => [
                'current_page' => $instructors->currentPage(),
                'last_page' => $instructors->lastPage(),
                'per_page' => $instructors->perPage(),
                'total' => $instructors->total(),
            ],
        ]);
    }

    public function show(int $id): InstructorDetailResource
    {
        $instructor = User::query()->where('role', 'teacher')
            ->with([
                'courses' => fn ($query) => $query
                    ->withCount('enrollments')
                    ->withCount(['enrollments as completed_enrollments_count' => fn ($enrollments) => $enrollments->where('status', 'completed')]),
                'instructorReviewsReceived' => fn ($query) => $query
                    ->with('student:id,name,avatar')->latest()->limit(10),
            ])
            ->withCount('instructorReviewsReceived')
            ->withAvg('instructorReviewsReceived', 'rating')
            ->findOrFail($id);

        $courseIds = $instructor->courses->pluck('id');
        $studentsCount = Enrollment::query()->whereIn('course_id', $courseIds)->distinct('student_id')->count('student_id');
        $enrollmentsCount = Enrollment::query()->whereIn('course_id', $courseIds)->count();

        $courses = $instructor->courses->map(function ($course) {
            $sales = $course->payments()->where('status', 'succeeded')
                ->select('currency', DB::raw('SUM(amount) as total'))
                ->groupBy('currency')->get()
                ->map(fn ($sale) => ['currency' => $sale->currency, 'total' => (float) $sale->total]);
            $enrollments = (int) $course->enrollments_count;
            $completed = (int) $course->completed_enrollments_count;

            return [
                'id' => $course->id,
                'title' => $course->title,
                'is_published' => (bool) $course->is_published,
                'enrollments_count' => $enrollments,
                'completed_enrollments_count' => $completed,
                'completion_rate' => $enrollments > 0 ? round($completed / $enrollments * 100, 1) : 0,
                'revenue' => $sales,
            ];
        });

        return new InstructorDetailResource([
            'instructor' => [
                'id' => $instructor->id,
                'name' => $instructor->name,
                'email' => $instructor->email,
                'avatar' => $instructor->avatar,
                'bio' => $instructor->bio,
                'specialization' => $instructor->specialization,
                'approval_status' => $instructor->approval_status,
                'is_active' => (bool) $instructor->is_active,
                'joined_at' => $instructor->created_at?->toIso8601String(),
            ],
            'statistics' => [
                'courses_count' => $instructor->courses->count(),
                'published_courses' => $instructor->courses->where('is_published', true)->count(),
                'draft_courses' => $instructor->courses->where('is_published', false)->count(),
                'total_enrollments' => $enrollmentsCount,
                'unique_students' => $studentsCount,
                'average_rating' => $instructor->instructor_reviews_received_avg_rating,
                'reviews_count' => (int) $instructor->instructor_reviews_received_count,
            ],
            'courses' => $courses->values()->all(),
            'recent_reviews' => $instructor->instructorReviewsReceived->map(fn ($review) => [
                'id' => $review->id,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'created_at' => $review->created_at?->toIso8601String(),
                'student' => $review->student ? [
                    'id' => $review->student->id,
                    'name' => $review->student->name,
                    'avatar' => $review->student->avatar,
                ] : null,
            ])->values()->all(),
        ]);
    }

    public function updateApproval(InstructorApprovalRequest $request, int $id): JsonResponse
    {
        $updated = User::query()->where('id', $id)->where('role', 'teacher')
            ->where('approval_status', 'pending')
            ->update(['approval_status' => $request->validated('approval_status'), 'updated_at' => now()]);

        if (! $updated) {
            $instructor = User::query()->where('id', $id)->where('role', 'teacher')->first();
            if (! $instructor) {
                return response()->json(['success' => false, 'message' => 'Instructor not found.'], 404);
            }

            return response()->json([
                'success' => false,
                'message' => 'This application has already been reviewed. Refresh the instructor data.',
                'current_status' => $instructor->approval_status,
            ], 409);
        }

        return response()->json([
            'success' => true,
            'message' => 'Instructor application updated successfully.',
            'data' => User::query()->where('role', 'teacher')->findOrFail($id)->only(['id', 'name', 'email', 'approval_status', 'is_active']),
        ]);
    }

    public function updateStatus(InstructorStatusRequest $request, int $id): JsonResponse
    {
        $instructor = User::query()->where('role', 'teacher')->find($id);
        if (! $instructor) {
            return response()->json(['success' => false, 'message' => 'Instructor not found.'], 404);
        }

        $instructor->is_active = (bool) $request->validated('is_active');
        $instructor->save();

        return response()->json([
            'success' => true,
            'message' => 'Instructor account status updated successfully.',
            'data' => $instructor->only(['id', 'name', 'is_active', 'approval_status']),
        ]);
    }
}
