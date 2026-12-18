<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Instructor\AiAssessmentController;
use App\Http\Controllers\Instructor\AiGradingController;
use App\Http\Controllers\Instructor\DashboardController as InstructorDashboardController;
use App\Http\Controllers\Public\HomeController;
use App\Http\Controllers\Student\AiConversationController;
use App\Http\Controllers\Student\DashboardController as StudentDashboardController;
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

Route::middleware(['auth:sanctum', 'active', 'instructor'])->prefix('instructor')->name('instructor.')->group(function () {
    Route::get('dashboard', [InstructorDashboardController::class, 'index'])->name('dashboard');

    Route::get('assessments/generate/lessons', [AiAssessmentController::class, 'sources'])->name('assessments.generate.sources');
    Route::get('assessments/generate/lessons/{id}', [AiAssessmentController::class, 'lesson'])->whereNumber('id')->name('assessments.generate.lesson');
    Route::post('assessments/generate', [AiAssessmentController::class, 'generate'])->middleware('throttle:10,1')->name('assessments.generate');

    Route::post('submissions/{id}/ai-grade', [AiGradingController::class, 'suggest'])->whereNumber('id')->middleware('throttle:10,1')->name('submissions.ai-grade');
});

Route::get('home', [HomeController::class, 'index'])->name('public.home');

Route::middleware(['auth:sanctum', 'active', 'student'])->prefix('student')->name('student.')->group(function () {
    Route::get('dashboard', [StudentDashboardController::class, 'index'])->name('dashboard');

    Route::get('ai/conversations', [AiConversationController::class, 'index'])->name('ai.index');
    Route::post('ai/conversations', [AiConversationController::class, 'store'])->name('ai.store');
    Route::get('ai/conversations/{id}', [AiConversationController::class, 'show'])->whereNumber('id')->name('ai.show');
    Route::patch('ai/conversations/{id}', [AiConversationController::class, 'update'])->whereNumber('id')->name('ai.update');
    Route::delete('ai/conversations/{id}', [AiConversationController::class, 'destroy'])->whereNumber('id')->name('ai.destroy');
    Route::post('ai/conversations/{id}/messages', [AiConversationController::class, 'message'])
        ->whereNumber('id')->middleware('throttle:20,1')->name('ai.message');
});
