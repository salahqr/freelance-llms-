<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LearningIndexRequest extends FormRequest
{
    public function rules(): array
    {
        $common = [
            'search' => 'sometimes|nullable|string|max:150',
            'teacher_id' => ['integer', Rule::exists('users', 'id')->where('role', 'teacher')],
            'page' => 'integer|min:1',
            'direction' => 'in:asc,desc',
        ];

        if ($this->routeIs('admin.courses.index')) {
            return $common + [
                'level' => 'in:beginner,intermediate,advanced',
                'published' => 'boolean',
                'min_price' => 'numeric|min:0',
                'max_price' => 'numeric|min:0'.($this->filled('min_price') ? '|gte:min_price' : ''),
                'sort' => 'in:title,price,created_at,enrollments_count',
            ];
        }

        return $common + [
            'course_id' => 'integer|exists:courses,id',
            'status' => 'in:active,completed,cancelled',
            'from' => 'date_format:Y-m-d',
            'to' => 'date_format:Y-m-d'.($this->filled('from') ? '|after_or_equal:from' : ''),
            'sort' => 'in:enrolled_at,completed_at,status',
        ];
    }
}
