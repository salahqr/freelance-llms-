<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('courses');

            $table->string('title', 255);
            $table->longText('content')->nullable();
            $table->string('video_url', 500)->nullable();
            $table->json('attachments')->nullable();
            $table->longText('extracted_content')->nullable();

            $table->integer('duration_seconds')->nullable();
            $table->integer('position');
            $table->boolean('is_published')->default(false);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
