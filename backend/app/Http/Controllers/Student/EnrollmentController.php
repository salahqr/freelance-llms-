<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\EnrollmentIndexRequest;
use App\Http\Requests\Student\EnrollRequest;
use App\Models\Enrollment;
use App\Services\Public\CatalogService;
use App\Services\Student\LearningService;
use Illuminate\Http\JsonResponse;

class EnrollmentController extends Controller
{
    public function __construct(
        private readonly LearningService $learning,
        private readonly CatalogService $catalog,
    ) {}

    public function index(EnrollmentIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $search = mb_strtolower(trim($filters['search'] ?? ''));

        $enrollments = $this->learning->enrollmentCards($request->user())
            ->filter(fn ($e) => empty($filters['status']) || $e['status'] === $filters['status'])
            ->filter(fn ($e) => $search === '' || str_contains(mb_strtolower($e['course']['title'] ?? ''), $search))
            ->values();

        return response()->json([
            'success' => true,
            'data' => ['enrollments' => $enrollments],
        ])->header('Cache-Control', 'no-store, private');
    }

    /** Free courses only. Paid courses go through /payments/checkout (Stripe). */
    public function store(EnrollRequest $request): JsonResponse
    {
        $student = $request->user();
        $course = $this->catalog->visibleCourses()->find($request->integer('course_id'));

        abort_if(! $course, 404, 'Course not found.');

        if ((float) $course->price > 0) {
            return response()->json([
                'message' => 'This is a paid course. Please complete checkout.',
                'errors' => ['course_id' => ['Payment required.']],
            ], 422);
        }

        abort_if($this->learning->enrollmentFor($student, $course->id), 409, 'You are already enrolled in this course.');

        // (student, course) is unique: a cancelled enrollment is re-activated.
        $enrollment = Enrollment::query()->firstOrNew(['student_id' => $student->id, 'course_id' => $course->id]);
        $enrollment->fill([
            'payment_id' => null,
            'status' => 'active',
            'enrolled_at' => now(),
            'completed_at' => null,
        ])->save();

        return response()->json([
            'success' => true,
            'data' => $this->learning->enrollmentPayload($enrollment),
        ], 201);
    }
}
