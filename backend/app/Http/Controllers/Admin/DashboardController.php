<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DashboardFilterRequest;
use App\Http\Resources\Admin\DashboardResource;
use App\Http\Resources\Admin\TopCourseResource;
use App\Services\Admin\AdminDashboardService;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __construct(private readonly AdminDashboardService $dashboard)
    {
    }

    public function index(DashboardFilterRequest $request): JsonResponse
    {
        return (new DashboardResource($this->dashboard->getDashboard($request->filters())))
            ->response()
            ->header('Cache-Control', 'no-store, private');
    }

    public function topCourses(DashboardFilterRequest $request): JsonResponse
    {
        $result = $this->dashboard->getTopCoursesFor($request->filters());

        return response()->json([
            'success' => true,
            'data' => [
                'top_courses' => TopCourseResource::collection($result['top_courses'])->resolve($request),
                'meta' => $result['meta'],
            ],
        ])->header('Cache-Control', 'no-store, private');
    }
}
