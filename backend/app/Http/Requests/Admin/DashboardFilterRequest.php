<?php

namespace App\Http\Requests\Admin;

use App\Services\Admin\AdminDashboardService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DashboardFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'period' => ['sometimes', Rule::in(AdminDashboardService::PERIODS)],
            'start_date' => ['required_if:period,custom', 'nullable', 'date_format:Y-m-d', 'before_or_equal:today'],
            'end_date' => ['required_if:period,custom', 'nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'group_by' => ['sometimes', 'nullable', Rule::in(AdminDashboardService::GROUPS)],
            'sort_by' => ['sometimes', Rule::in(AdminDashboardService::SORTS)],
            'limit' => ['sometimes', 'integer', 'min:1', 'max:20'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
        ];
    }

    public function messages(): array
    {
        return [
            'end_date.after_or_equal' => 'The end date must be on or after the start date.',
            'start_date.required_if' => 'Choose a start date for a custom range.',
            'end_date.required_if' => 'Choose an end date for a custom range.',
            'start_date.before_or_equal' => 'The start date cannot be in the future.',
        ];
    }

    public function after(): array
    {
        return [
            function ($validator) {
                $start = $this->input('start_date');
                $end = $this->input('end_date');
                if ($this->input('period') !== 'custom' || ! $start || ! $end || $validator->errors()->isNotEmpty()) {
                    return;
                }
                if ((new \DateTimeImmutable($start))->diff(new \DateTimeImmutable($end))->days > 366 * 5) {
                    $validator->errors()->add('end_date', 'The custom range cannot be longer than five years.');
                }
            },
        ];
    }

    public function filters(): array
    {
        return $this->validated();
    }
}
