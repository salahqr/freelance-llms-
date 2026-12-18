<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

/** Settings for the AI Assessment Generator. */
class GenerateAssessmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'lesson_id' => ['required', 'integer'],
            'type' => ['required', 'in:quiz,assignment,both'],
            'difficulty' => ['required', 'in:beginner,intermediate,advanced'],
            'question_count' => ['nullable', 'integer', 'min:3', 'max:10'],
            'question_types' => ['nullable', 'array', 'min:1'],
            'question_types.*' => ['in:mcq,true_false,short_answer'],
            'instructions' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'lesson_id.required' => 'Select a course and lesson first.',
            'question_count.min' => 'Ask for at least 3 questions.',
            'question_count.max' => 'Ask for at most 10 questions.',
        ];
    }
}
