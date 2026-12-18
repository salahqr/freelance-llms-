<?php

namespace App\Http\Resources\Public;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Course card / details. Expects CatalogService::withCourseStats() for the derived fields. */
class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'teacher_id' => $this->teacher_id,
            'title' => $this->title,
            'description' => $this->description,
            'thumbnail' => $this->thumbnail,
            'learning_outcomes' => $this->learning_outcomes,
            'level' => $this->level,
            'price' => (float) $this->price,
            'is_free' => (float) $this->price <= 0,
            'is_published' => (bool) $this->is_published,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'teacher' => $this->whenLoaded('teacher', fn () => $this->teacher ? [
                'id' => $this->teacher->id,
                'name' => $this->teacher->name,
                'avatar' => $this->teacher->avatar,
                'specialization' => $this->teacher->specialization,
            ] : null),
            'rating' => round((float) $this->reviews_avg_rating, 1),
            'reviews_count' => (int) $this->reviews_count,
            'students_count' => (int) $this->students_count,
            'lessons_count' => (int) $this->lessons_count,
            'duration_seconds' => (int) $this->duration_seconds,
        ];
    }
}
