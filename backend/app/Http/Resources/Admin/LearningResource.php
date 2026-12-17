<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use Illuminate\Http\Resources\Json\JsonResource;

class LearningResource extends JsonResource
{
    public static function listing($query, array $stats, array $extra = [])
    {
        return self::collection($query->paginate(10))->additional([
            'stats' => $stats,
            'teachers' => User::where('role', 'teacher')->orderBy('name')->get(['id', 'name']),
        ] + $extra);
    }
}
