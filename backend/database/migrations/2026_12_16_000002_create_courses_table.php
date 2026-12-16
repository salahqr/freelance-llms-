<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained('users');

            $table->string('title', 255);
            $table->text('description')->nullable();
            $table->string('thumbnail', 500)->nullable();
            $table->text('learning_outcomes')->nullable();
            $table->enum('level', ['beginner', 'intermediate', 'advanced']);

            $table->decimal('price', 10, 2)->default(0);
            $table->boolean('is_published')->default(false);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('courses');
    }
};
