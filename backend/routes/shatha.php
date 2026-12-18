<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Instructor\AiAssessmentController;
use App\Http\Controllers\Instructor\AiGradingController;
use App\Http\Controllers\Instructor\DashboardController as InstructorDashboardController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->name('auth.')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me'])->name('me');
        Route::post('logout', [AuthController::class, 'logout'])->name('logout');
    });
});

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::put('profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::put('profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');

    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('dashboard/top-courses', [DashboardController::class, 'topCourses'])->name('dashboard.top-courses');

    Route::get('reviews/{type}', [ReviewController::class, 'index'])->whereIn('type', ReviewController::TYPES)->name('reviews.index');
    Route::get('reviews/{type}/{id}', [ReviewController::class, 'show'])->whereIn('type', ReviewController::TYPES)->whereNumber('id')->name('reviews.show');
    Route::delete('reviews/{type}/{id}', [ReviewController::class, 'destroy'])->whereIn('type', ReviewController::TYPES)->whereNumber('id')->name('reviews.destroy');
});

/*
| Instructor: dashboard overview, AI assessment generator and AI-assisted grading.
| Every record is looked up through the signed-in instructor's own courses (InstructorService),
| so another instructor's lesson or submission answers 404.
| The AI routes call Google Gemini from the server (GEMINI_API_KEY) and are limited to 10 requests a minute.
*/
Route::middleware(['auth:sanctum', 'active', 'instructor'])->prefix('instructor')->name('instructor.')->group(function () {
    Route::get('dashboard', [InstructorDashboardController::class, 'index'])->name('dashboard');

    // AI generator: lesson picker, lesson content, then UNSAVED drafts.
    Route::get('assessments/generate/lessons', [AiAssessmentController::class, 'sources'])->name('assessments.generate.sources');
    Route::get('assessments/generate/lessons/{id}', [AiAssessmentController::class, 'lesson'])->whereNumber('id')->name('assessments.generate.lesson');
    Route::post('assessments/generate', [AiAssessmentController::class, 'generate'])->middleware('throttle:10,1')->name('assessments.generate');

    // AI grading: saves a suggestion only; the final grade is set by the instructor's manual grading.
    Route::post('submissions/{id}/ai-grade', [AiGradingController::class, 'suggest'])->whereNumber('id')->middleware('throttle:10,1')->name('submissions.ai-grade');
});
