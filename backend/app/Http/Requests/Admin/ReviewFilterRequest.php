<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewFilterRequest extends FormRequest
{
    public const SORTS = ['newest', 'oldest', 'highest', 'lowest'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'sort_by' => ['nullable', Rule::in(self::SORTS)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'between:5,50'],
        ];
    }

    public function messages(): array
    {
        return [
            'rating.between' => 'The rating must be between 1 and 5 stars.',
            'end_date.after_or_equal' => 'The end date must be on or after the start date.',
            'sort_by.in' => 'Choose a valid sort option.',
        ];
    }
}
