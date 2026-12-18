<?php

namespace App\Http\Requests\Instructor;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Create / edit a lesson.
 * attachments: files already saved ({name, size, type, path}) plus new files sent as
 * data URLs ({name, size, type, data}); LessonController checks and stores the new ones.
 */
class LessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'content' => ['required', 'string', 'max:100000'],
            'video_url' => ['nullable', 'url:http,https', 'max:500'],
            'duration_seconds' => ['required', 'integer', 'min:1', 'max:86400'],
            'is_published' => ['sometimes', 'boolean'],
            'attachments' => ['nullable', 'array', 'max:10'],
            'attachments.*.name' => ['required', 'string', 'max:255'],
            'attachments.*.size' => ['nullable', 'integer', 'min:0'],
            'attachments.*.type' => ['nullable', 'string', 'max:150'],
            'attachments.*.path' => ['nullable', 'string', 'max:500'],
            'attachments.*.data' => ['nullable', 'string', 'max:14000000'],
        ];
    }

    public function messages(): array
    {
        return [
            'video_url.url' => 'Enter a full video link starting with http:// or https://.',
            'duration_seconds.min' => 'Enter a duration in minutes.',
            'attachments.max' => 'A lesson can have up to 10 attachments.',
        ];
    }
}
