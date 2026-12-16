<?php

use App\Http\Controllers\Api\Admin\PaymentController;
use App\Http\Controllers\Api\Admin\StudentController;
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