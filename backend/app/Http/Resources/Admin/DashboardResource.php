<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardResource extends JsonResource
{
    public static $wrap = null;

    public function toArray(Request $request): array
    {
        $data = $this->resource;

        return [
            'success' => true,
            'data' => [
                'statistics' => $data['statistics'],
                'charts' => $data['charts'],
                'top_courses' => TopCourseResource::collection($data['top_courses'])->resolve($request),
                'pending_instructors' => [
                    'total' => $data['pending_instructors']['total'],
                    'items' => PendingInstructorResource::collection($data['pending_instructors']['items'])->resolve($request),
                ],
                'recent_transactions' => RecentTransactionResource::collection($data['recent_transactions'])->resolve($request),
                'meta' => $data['meta'],
            ],
        ];
    }
}
