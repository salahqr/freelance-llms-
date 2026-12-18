<?php

use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\EnrollmentController;
use App\Http\Controllers\Instructor\AssessmentController;
use App\Http\Controllers\PublicInstructorController;
use App\Http\Controllers\Student\AssessmentController as StudentAssessmentController;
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

Route::middleware(['auth:sanctum', 'active', 'instructor'])->prefix('instructor')->controller(AssessmentController::class)->group(function () {
    Route::get('assessment-options', 'options');
    Route::get('assessments', 'index');
    Route::post('assessments', 'save');
    Route::get('assessments/{id}', 'show')->whereNumber('id');
    Route::put('assessments/{id}', 'save')->whereNumber('id');
    Route::patch('assessments/{id}/visibility', 'visibility')->whereNumber('id');
    Route::delete('assessments/{id}', 'destroy')->whereNumber('id');
    Route::get('submissions', 'submissions');
    Route::get('submissions/{id}', 'review')->whereNumber('id');
    Route::get('submissions/{id}/attachment', 'attachment')->whereNumber('id');
    Route::patch('submissions/{id}/grade', 'grade')->whereNumber('id');
});

Route::middleware(['auth:sanctum', 'active', 'student'])->prefix('student/assessments')->controller(StudentAssessmentController::class)->group(function () {
    Route::get('/', 'index');
    Route::get('{id}', 'show')->whereNumber('id');
    Route::post('{id}/start', 'start')->whereNumber('id');
    Route::post('{id}/submit', 'submit')->whereNumber('id');
});
