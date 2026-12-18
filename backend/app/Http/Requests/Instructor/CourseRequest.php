<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

/** Create / edit a course. The thumbnail is "preset:N", the current value, or a new image as a data URL. */
class CourseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
            'learning_outcomes' => ['nullable', 'string', 'max:3000'],
            'level' => ['required', 'in:beginner,intermediate,advanced'],
            'price' => ['required', 'numeric', 'min:0', 'max:9999'],
            'thumbnail' => ['nullable', 'string', 'max:3000000'],
            'is_published' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'level.in' => 'Choose beginner, intermediate or advanced.',
            'price.min' => 'The price cannot be negative. Use 0 for a free course.',
        ];
    }
}
