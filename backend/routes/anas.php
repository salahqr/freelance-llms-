<?php

use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Admin\StudentController;
use App\Http\Controllers\Instructor\AnalyticsController as InstructorAnalyticsController;
use App\Http\Controllers\Instructor\ReviewController as InstructorReviewController;
use App\Http\Controllers\Instructor\StudentController as InstructorStudentController;
use App\Http\Controllers\Student\CheckoutController as StudentCheckoutController;
use App\Http\Controllers\Student\ProgressController as StudentProgressController;
use App\Http\Controllers\Student\ResultController as StudentResultController;
use App\Http\Middleware\EnsureUserIsInstructor;
use App\Http\Middleware\EnsureUserIsStudent;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\PublicAuthController;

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
        Route::get('/reviews', [InstructorReviewController::class, 'index']);
    });

Route::prefix('student')
    ->middleware(['auth:sanctum', EnsureUserIsStudent::class, 'active'])
    ->group(function () {
        Route::get('/results', [StudentResultController::class, 'index']);
        Route::get('/results/{submissionId}', [StudentResultController::class, 'show'])
            ->whereNumber('submissionId');
        Route::get('/progress', [StudentProgressController::class, 'index']);

        Route::get('/checkout/course/{courseId}', [StudentCheckoutController::class, 'showCourse'])
            ->whereNumber('courseId');
        Route::post('/checkout/session', [StudentCheckoutController::class, 'createSession']);
        Route::post('/checkout/verify', [StudentCheckoutController::class, 'verifySession']);
    });

Route::prefix('auth')->group(function () {
    Route::post('/register', [PublicAuthController::class, 'register']);
    Route::post('/forgot-password', [PublicAuthController::class, 'forgotPassword'])
        ->middleware('throttle:6,1');
    Route::post('/reset-password', [PublicAuthController::class, 'resetPassword'])
        ->middleware('throttle:6,1');
});
