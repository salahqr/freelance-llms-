<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained('lessons');

            $table->enum('type', ['quiz', 'assignment']);
            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->enum('difficulty', ['beginner', 'intermediate', 'advanced'])->nullable();

            $table->json('questions')->nullable();
            $table->decimal('passing_score', 5, 2)->nullable();
            $table->integer('time_limit_minutes')->nullable();

            $table->text('requirements')->nullable();
            $table->text('deliverables')->nullable();
            $table->text('evaluation_criteria')->nullable();
            $table->longText('model_answer')->nullable();
            $table->timestamp('due_date')->nullable();

            $table->decimal('max_grade', 8, 2);
            $table->boolean('created_by_ai')->default(false);
            $table->boolean('is_published')->default(false);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assessments');
    }
};
