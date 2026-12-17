<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (int) $this->resource['student']->id,
            'name' => $this->resource['student']->name,
            'email' => $this->resource['student']->email,
            'avatar' => $this->resource['student']->avatar,
            'bio' => $this->resource['student']->bio,
            'is_active' => (bool) $this->resource['student']->is_active,
            'joined_at' => $this->resource['student']->created_at,
            'stats' => $this->resource['stats'],
            'courses' => $this->resource['courses'],
            'assessments' => $this->resource['assessments'],
            'payments' => $this->resource['payments'],
        ];
    }
}