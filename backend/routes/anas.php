<?php

use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Instructor\AnalyticsController as InstructorAnalyticsController;
use App\Http\Controllers\Instructor\StudentController as InstructorStudentController;
use App\Http\Middleware\EnsureUserIsInstructor;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'admin', 'active'])
    ->group(function () {
        Route::get('/students', [StudentController::class, 'index']);
        Route::get('/students/{id}', [StudentController::class, 'show']);
        Route::patch('/students/{id}/status', [StudentController::class, 'updateStatus']);

        Route::get('/payments', [PaymentController::class, 'index']);
        Route::get('/payments/{id}', [PaymentController::class, 'show']);
    });

Route::prefix('instructor')
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active'])
    ->group(function () {
        Route::get('/students', [InstructorStudentController::class, 'index']);
        Route::get('/students/{studentId}', [InstructorStudentController::class, 'show'])
            ->whereNumber('studentId');
        Route::get('/analytics', [InstructorAnalyticsController::class, 'index']);
    });
