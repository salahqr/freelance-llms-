<?php

use App\Http\Controllers\Admin\InstructorController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {
        Route::get('/instructors', [InstructorController::class, 'index']);
        Route::get('/instructors/{id}', [InstructorController::class, 'show']);
        Route::patch('/instructors/{id}/approval', [InstructorController::class, 'updateApproval']);
        Route::patch('/instructors/{id}/status', [InstructorController::class, 'updateStatus']);
    });
