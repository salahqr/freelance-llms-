<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Submission extends Model
{
    use HasFactory;

    protected $fillable = [
        'assessment_id', 'student_id', 'answers', 'content', 'file_path',
        'grade', 'feedback', 'ai_suggested_grade', 'ai_feedback', 'status',
        'started_at', 'submitted_at', 'graded_at',
    ];

    protected function casts(): array
    {
        return [
            'answers' => 'array',
            'grade' => 'decimal:2',
            'ai_suggested_grade' => 'decimal:2',
            'started_at' => 'datetime',
            'submitted_at' => 'datetime',
            'graded_at' => 'datetime',
        ];
    }

    public function assessment(): BelongsTo
    {
        return $this->belongsTo(Assessment::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
