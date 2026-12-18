<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Instructor\ProfileController;
use App\Http\Controllers\Instructor\ReviewController;
use App\Http\Controllers\Student\PurchaseController;
use App\Http\Controllers\Student\ProfileController as StudentProfileController;
use App\Http\Middleware\EnsureUserIsInstructor;
use App\Http\Middleware\EnsureUserIsStudent;

Route::get('instructor/reviews', [ReviewController::class, 'index'])
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active']);

Route::prefix('instructor/profile')
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active'])
    ->group(function () {
        Route::put('/', [ProfileController::class, 'update']);
        Route::put('password', [ProfileController::class, 'updatePassword']);
    });

Route::get('student/purchases', [PurchaseController::class, 'index'])
    ->middleware(['auth:sanctum', EnsureUserIsStudent::class, 'active']);

Route::prefix('student/profile')
    ->middleware(['auth:sanctum', EnsureUserIsStudent::class, 'active'])
    ->group(function () {
        Route::put('/', [StudentProfileController::class, 'update']);
        Route::put('password', [StudentProfileController::class, 'updatePassword']);
    });
