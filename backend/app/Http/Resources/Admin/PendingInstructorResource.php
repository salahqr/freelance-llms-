<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PendingInstructorResource extends JsonResource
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
            'registered_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
