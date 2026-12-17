<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'avatar' => $this->avatar,
            'is_active' => (bool) $this->is_active,
            'enrolled_courses_count' => (int) ($this->enrolled_courses_count ?? 0),
            'completed_courses_count' => (int) ($this->completed_courses_count ?? 0),
            'average_grade' => $this->average_grade !== null ? round((float) $this->average_grade, 2) : null,
            'joined_at' => $this->created_at,
        ];
    }
}