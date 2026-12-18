<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\Public\CourseResource;
use App\Http\Resources\Public\InstructorResource;
use App\Http\Resources\Public\ReviewResource;
use App\Models\CourseReview;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Public\CatalogService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function __construct(private readonly CatalogService $catalog) {}

    public function index(Request $request): JsonResponse
    {
        $courses = $this->catalog->withCourseStats($this->catalog->visibleCourses())->get();

        $instructors = $this->catalog->withInstructorStats($this->catalog->approvedInstructors())
            ->orderByDesc('rating')->orderBy('id')->limit(4)->get();

        $reviews = CourseReview::query()
            ->with(['student:id,name,avatar', 'course:id,title'])
            ->where('rating', '>=', 4)
            ->whereNotNull('comment')->where('comment', '!=', '')
            ->whereIn('course_id', $this->catalog->visibleCourses()->select('courses.id'))
            ->latest('id')->limit(6)->get();

        return response()->json([
            'success' => true,
            'data' => [
                'courses' => CourseResource::collection($courses->sortBy('id')->values())->resolve($request),
                'featured_courses' => CourseResource::collection($courses->sortByDesc('reviews_avg_rating')->take(3)->values())->resolve($request),
                'popular_courses' => CourseResource::collection($courses->sortByDesc('students_count')->take(6)->values())->resolve($request),
                'instructors' => InstructorResource::collection($instructors)->resolve($request),
                'reviews' => ReviewResource::collection($reviews)->resolve($request),
                'stats' => [
                    'courses' => $courses->count(),
                    'instructors' => $this->catalog->approvedInstructors()->count(),
                    'students' => User::query()->where('role', 'student')->count(),
                    'reviews' => CourseReview::query()->whereIn('course_id', $this->catalog->visibleCourses()->select('courses.id'))->count(),
                    'lessons' => Lesson::query()->where('is_published', true)
                        ->whereHas('course', fn (Builder $q) => $q->where('is_published', true))->count(),
                ],
            ],
        ]);
    }
}
