<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ProfileController;
use App\Http\Controllers\Admin\ReviewController;
use App\Http\Controllers\Auth\AuthController;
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
