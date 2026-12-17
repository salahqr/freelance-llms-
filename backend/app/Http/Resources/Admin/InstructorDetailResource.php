<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InstructorDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'instructor' => $this->resource['instructor'],
            'statistics' => $this->resource['statistics'],
            'courses' => $this->resource['courses'],
            'recent_reviews' => $this->resource['recent_reviews'],
        ];
    }
}
