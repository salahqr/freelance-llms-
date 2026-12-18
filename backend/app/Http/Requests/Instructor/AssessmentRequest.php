<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Create / edit a quiz or an assignment (also used to save an AI draft).
 * Quiz questions keep the existing JSON shape:
 * {id, type: mcq|true_false|short_answer, question, options[], correct_answer, explanation, keywords[], points}
 */
class AssessmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isQuiz = $this->input('type') === 'quiz';

        return [
            'lesson_id' => ['required', 'integer'],
            'type' => ['required', 'in:quiz,assignment'],
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'difficulty' => ['nullable', 'in:beginner,intermediate,advanced'],
            'passing_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'due_date' => ['nullable', 'date'],
            'is_published' => ['sometimes', 'boolean'],
            'created_by_ai' => ['sometimes', 'boolean'],

            // Quiz
            'time_limit_minutes' => ['nullable', 'integer', 'min:1', 'max:300'],
            'questions' => $isQuiz ? ['required', 'array', 'min:1', 'max:50'] : ['nullable'],
            'questions.*.id' => ['nullable', 'string', 'max:20'],
            'questions.*.type' => $isQuiz ? ['required', 'in:mcq,true_false,short_answer'] : [],
            'questions.*.question' => $isQuiz ? ['required', 'string', 'max:2000'] : [],
            'questions.*.options' => ['nullable', 'array', 'max:6'],
            'questions.*.options.*' => ['nullable', 'string', 'max:500'],
            'questions.*.correct_answer' => ['nullable', 'string', 'max:2000'],
            'questions.*.explanation' => ['nullable', 'string', 'max:2000'],
            'questions.*.keywords' => ['nullable', 'array', 'max:15'],
            'questions.*.keywords.*' => ['string', 'max:50'],
            'questions.*.points' => $isQuiz ? ['required', 'numeric', 'min:0.5', 'max:100'] : [],

            // Assignment
            'requirements' => $isQuiz ? ['nullable', 'string'] : ['required', 'string', 'max:5000'],
            'deliverables' => ['nullable', 'string', 'max:5000'],
            'evaluation_criteria' => ['nullable', 'string', 'max:5000'],
            'model_answer' => ['nullable', 'string', 'max:10000'],
            'max_grade' => $isQuiz ? ['nullable'] : ['required', 'numeric', 'min:1', 'max:1000'],
        ];
    }

    /** Checks each question: options, a valid correct answer. */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($this->input('type') !== 'quiz' || ! is_array($this->input('questions'))) {
                return;
            }

            foreach ($this->input('questions') as $i => $q) {
                $n = $i + 1;
                $options = array_values(array_filter(array_map('trim', (array) ($q['options'] ?? [])), 'strlen'));
                $type = $q['type'] ?? null;

                if ($type === 'mcq' && count($options) < 2) {
                    $validator->errors()->add("questions.$i", "Question $n needs at least two options.");
                } elseif (in_array($type, ['mcq', 'true_false'], true) && ! in_array(trim((string) ($q['correct_answer'] ?? '')), $options, true)) {
                    $validator->errors()->add("questions.$i", "Question $n needs a correct answer from its options.");
                }
            }
        }];
    }

    public function messages(): array
    {
        return [
            'questions.required' => 'Add at least one question.',
            'requirements.required' => 'Requirements are required for assignments.',
            'max_grade.required' => 'Maximum grade is required for assignments.',
        ];
    }
}
