<?php

namespace App\Http\Resources\Public;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar' => $this->avatar,
            'specialization' => $this->specialization,
            'bio' => $this->bio,
            'created_at' => $this->created_at?->toIso8601String(),
            'courses_count' => (int) $this->courses_count,
            'rating' => round((float) $this->rating, 1),
            'reviews_count' => (int) $this->reviews_count,
            'students_count' => (int) $this->students_count,
        ];
    }
}
