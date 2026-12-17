<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'avatar' => $this->avatar,
            'specialization' => $this->specialization,
            'approval_status' => $this->approval_status,
            'is_active' => (bool) $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'courses_count' => (int) ($this->courses_count ?? 0),
            'students_count' => (int) ($this->students_count ?? 0),
            'enrollments_count' => (int) ($this->enrollments_count ?? 0),
            'instructor_reviews_received_count' => (int) ($this->instructor_reviews_received_count ?? 0),
            'instructor_reviews_received_avg_rating' => $this->instructor_reviews_received_avg_rating,
        ];
    }
}
