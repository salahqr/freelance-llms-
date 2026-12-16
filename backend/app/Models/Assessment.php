<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Assessment extends Model
{
    use HasFactory;

    protected $fillable = [
        'lesson_id', 'type', 'title', 'description', 'difficulty',
        'questions', 'passing_score', 'time_limit_minutes',
        'requirements', 'deliverables', 'evaluation_criteria', 'model_answer', 'due_date',
        'max_grade', 'created_by_ai', 'is_published',
    ];

    // model_answer is for instructors and AI grading only — never send it to students.
    protected $hidden = ['model_answer'];

    protected function casts(): array
    {
        return [
            'questions' => 'array',
            'passing_score' => 'decimal:2',
            'max_grade' => 'decimal:2',
            'due_date' => 'datetime',
            'created_by_ai' => 'boolean',
            'is_published' => 'boolean',
        ];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }
}
