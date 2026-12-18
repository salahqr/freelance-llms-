<?php

namespace App\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CourseIndexRequest extends FormRequest
{
    public const SORTS = ['newest', 'popular', 'rating', 'price_asc', 'price_desc'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'level' => ['nullable', Rule::in(['beginner', 'intermediate', 'advanced'])],
            'price' => ['nullable', Rule::in(['free', 'paid'])],
            'min_rating' => ['nullable', 'numeric', 'between:0,5'],
            'sort' => ['nullable', Rule::in(self::SORTS)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'between:1,50'],
        ];
    }

    public function messages(): array
    {
        return [
            'level.in' => 'Choose a valid level.',
            'price.in' => 'Choose free or paid.',
            'min_rating.between' => 'The rating must be between 0 and 5.',
            'sort.in' => 'Choose a valid sort option.',
        ];
    }
}
