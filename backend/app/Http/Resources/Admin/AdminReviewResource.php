<?php

namespace App\Http\Resources\Admin;

use App\Models\CourseReview;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isCourse = $this->resource instanceof CourseReview;

        return [
            'id' => $this->id,
            'type' => $isCourse ? 'courses' : 'instructors',
            'rating' => (int) $this->rating,
            'comment' => $this->comment,
            'created_at' => $this->created_at?->toIso8601String(),
            'student' => [
                'id' => $this->student?->id,
                'name' => $this->student?->name,
                'avatar' => $this->student?->avatar,
            ],
            'course' => $isCourse ? [
                'id' => $this->course?->id,
                'title' => $this->course?->title,
                'thumbnail' => $this->course?->thumbnail,
            ] : null,
            'instructor' => $isCourse ? null : [
                'id' => $this->teacher?->id,
                'name' => $this->teacher?->name,
                'avatar' => $this->teacher?->avatar,
            ],
        ];
    }
}
