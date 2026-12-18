<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\CourseController;
use App\Http\Controllers\Instructor\ReviewController;
use App\Http\Middleware\EnsureUserIsInstructor;

Route::get('instructor/reviews', [ReviewController::class, 'index'])
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active']);
