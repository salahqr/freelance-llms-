<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TopCourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'rank' => $this->rank,
            'id' => $this->id,
            'title' => $this->title,
            'thumbnail' => $this->thumbnail,
            'is_published' => (bool) $this->is_published,
            'instructor' => $this->teacher ? [
                'id' => $this->teacher->id,
                'name' => $this->teacher->name,
                'avatar' => $this->teacher->avatar,
            ] : null,
            'students_count' => (int) $this->students_count,
            'completed_count' => (int) $this->completed_count,
            'completion_rate' => $this->completion_rate === null ? null : round((float) $this->completion_rate, 1),
            'average_rating' => $this->average_rating === null ? null : round((float) $this->average_rating, 1),
            'reviews_count' => (int) $this->reviews_count,
            'revenue' => round((float) $this->revenue, 2),
            'currency' => $this->currency,
        ];
    }
}
