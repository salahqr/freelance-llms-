<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assessment_id')->constrained('assessments');
            $table->foreignId('student_id')->constrained('users');

            $table->json('answers')->nullable();
            $table->longText('content')->nullable();
            $table->string('file_path', 500)->nullable();

            $table->decimal('grade', 8, 2)->nullable();
            $table->text('feedback')->nullable();
            $table->decimal('ai_suggested_grade', 8, 2)->nullable();
            $table->text('ai_feedback')->nullable();

            $table->enum('status', ['in_progress', 'submitted', 'graded', 'returned'])->default('in_progress');

            $table->timestamp('started_at')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('graded_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('submissions');
    }
};
