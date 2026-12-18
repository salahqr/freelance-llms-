<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Public\CourseIndexRequest;
use App\Http\Resources\Public\CourseResource;
use App\Http\Resources\Public\InstructorResource;
use App\Http\Resources\Public\ReviewResource;
use App\Models\Course;
use App\Models\CourseReview;
use App\Models\Enrollment;
use App\Models\InstructorReview;
use App\Models\User;
use App\Services\Public\CatalogService;
use App\Services\Student\LearningService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseController extends Controller
{
    private const SORTS = [
        'newest' => ['created_at', 'desc'],
        'popular' => ['students_count', 'desc'],
        'rating' => ['reviews_avg_rating', 'desc'],
        'price_asc' => ['price', 'asc'],
        'price_desc' => ['price', 'desc'],
    ];

    public function __construct(
        private readonly CatalogService $catalog,
        private readonly LearningService $learning,
    ) {}

    public function index(CourseIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $query = $this->catalog->withCourseStats($this->catalog->visibleCourses());

        if (! empty($filters['search'])) {
            $term = CatalogService::likeTerm($filters['search']);
            $query->where(function (Builder $q) use ($term) {
                CatalogService::whereLike($q, 'courses.title', $term);
                CatalogService::whereLike($q, 'courses.description', $term, 'or');
                $q->orWhereHas('teacher', fn (Builder $t) => CatalogService::whereLike($t, 'name', $term));
            });
        }

        if (! empty($filters['level'])) {
            $query->where('level', $filters['level']);
        }

        if (($filters['price'] ?? null) === 'free') {
            $query->where('price', '<=', 0);
        } elseif (($filters['price'] ?? null) === 'paid') {
            $query->where('price', '>', 0);
        }

        if (! empty($filters['min_rating'])) {
            $query->whereRaw(
                '(SELECT COALESCE(AVG(rating), 0) FROM course_reviews WHERE course_reviews.course_id = courses.id) >= ?',
                [(float) $filters['min_rating']]
            );
        }

        [$column, $direction] = self::SORTS[$filters['sort'] ?? 'newest'];
        $page = $query->orderBy($column, $direction)->orderByDesc('courses.id')
            ->paginate($filters['per_page'] ?? 9);

        return response()->json([
            'success' => true,
            'data' => [
                'courses' => CourseResource::collection($page->items())->resolve($request),
                'meta' => $this->meta($page),
            ],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $course = $this->catalog->withCourseStats(Course::query())->find($id);
        $viewer = $request->user('sanctum');
        $isOwner = $viewer && $course && $viewer->id === $course->teacher_id;

        abort_if(! $course, 404, 'Course not found.');
        abort_if(! $isOwner && (! $course->is_published || ! $this->catalog->isApprovedInstructor($course->teacher()->first())), 404, 'Course not found.');

        $reviews = $course->reviews()->with('student:id,name,avatar')->latest()->latest('id')->get();
        $teacher = $this->catalog->withInstructorStats(User::query())->find($course->teacher_id);

        return response()->json([
            'success' => true,
            'data' => [
                ...(new CourseResource($course))->resolve($request),
                'teacher' => (new InstructorResource($teacher))->resolve($request),
                // Titles only: lesson content is for enrolled students.
                'curriculum' => $course->lessons()->where('is_published', true)->orderBy('position')
                    ->get(['id', 'title', 'position', 'duration_seconds']),
                'reviews' => ReviewResource::collection($reviews)->resolve($request),
                'rating_distribution' => $this->catalog->ratingDistribution($reviews),
                'viewer' => $viewer ? $this->viewer($viewer, $course) : null,
            ],
        ]);
    }

    private function viewer(User $viewer, Course $course): array
    {
        $enrollment = Enrollment::query()
            ->where('student_id', $viewer->id)
            ->where('course_id', $course->id)
            ->where('status', '!=', 'cancelled')
            ->first();

        return [
            'is_enrolled' => (bool) $enrollment,
            'enrollment_id' => $enrollment?->id,
            'progress' => $enrollment ? $this->learning->progress($enrollment) : null,
            'course_review' => CourseReview::query()->where('student_id', $viewer->id)->where('course_id', $course->id)->first(),
            'instructor_review' => InstructorReview::query()->where('student_id', $viewer->id)->where('teacher_id', $course->teacher_id)->first(),
        ];
    }

    private function meta($page): array
    {
        return [
            'current_page' => $page->currentPage(),
            'last_page' => $page->lastPage(),
            'per_page' => $page->perPage(),
            'total' => $page->total(),
            'from' => $page->firstItem(),
            'to' => $page->lastItem(),
        ];
    }
}
