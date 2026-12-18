<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Instructor\ProfileController;
use App\Http\Controllers\Instructor\ReviewController;
use App\Http\Middleware\EnsureUserIsInstructor;

Route::get('instructor/reviews', [ReviewController::class, 'index'])
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active']);

Route::prefix('instructor/profile')
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active'])
    ->group(function () {
        Route::put('/', [ProfileController::class, 'update']);
        Route::put('password', [ProfileController::class, 'updatePassword']);
    });
