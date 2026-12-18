<?php

use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\EnrollmentController;
use App\Http\Controllers\PublicInstructorController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'active', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('courses', [CourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{course}', [CourseController::class, 'show'])->whereNumber('course')->name('courses.show');
    Route::patch('courses/{course}/unpublish', [CourseController::class, 'unpublish'])->whereNumber('course')->name('courses.unpublish');
    Route::get('enrollments', [EnrollmentController::class, 'index'])->name('enrollments.index');
    Route::get('enrollments/{enrollment}', [EnrollmentController::class, 'show'])->whereNumber('enrollment')->name('enrollments.show');
});

Route::get('instructors', [PublicInstructorController::class, 'index']);
Route::get('instructors/{id}', [PublicInstructorController::class, 'show'])->whereNumber('id');
