<?php

use App\Http\Controllers\Admin\InstructorController;
use App\Http\Controllers\Instructor\AssessmentController as InstructorAssessmentController;
use App\Http\Controllers\Instructor\CourseController as InstructorCourseController;
use App\Http\Controllers\Instructor\LessonController as InstructorLessonController;
use App\Http\Controllers\Student\EnrollmentController as StudentEnrollmentController;
use App\Http\Controllers\Student\LearningController as StudentLearningController;
use App\Http\Controllers\Student\ReviewController as StudentReviewController;
use App\Http\Middleware\EnsureUserIsInstructor;
use App\Http\Middleware\EnsureUserIsStudent;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth:sanctum', 'admin'])
    ->group(function () {
        Route::get('/instructors', [InstructorController::class, 'index']);
        Route::get('/instructors/{id}', [InstructorController::class, 'show']);
        Route::patch('/instructors/{id}/approval', [InstructorController::class, 'updateApproval']);
        Route::patch('/instructors/{id}/status', [InstructorController::class, 'updateStatus']);
    });

Route::prefix('student')
    ->middleware(['auth:sanctum', EnsureUserIsStudent::class, 'active'])
    ->group(function () {
        Route::get('/enrollments', [StudentEnrollmentController::class, 'index']);
        Route::post('/enrollments', [StudentEnrollmentController::class, 'store']);
        Route::get('/courses/{courseId}/learn', [StudentLearningController::class, 'show'])->whereNumber('courseId');
        Route::patch('/lessons/{lessonId}/progress', [StudentLearningController::class, 'progress'])->whereNumber('lessonId');
        Route::post('/lessons/{lessonId}/complete', [StudentLearningController::class, 'complete'])->whereNumber('lessonId');
        Route::put('/courses/{courseId}/review', [StudentReviewController::class, 'course'])->whereNumber('courseId');
        Route::put('/instructors/{teacherId}/review', [StudentReviewController::class, 'instructor'])->whereNumber('teacherId');
    });

Route::prefix('instructor')
    ->middleware(['auth:sanctum', EnsureUserIsInstructor::class, 'active'])
    ->group(function () {
        Route::get('/courses', [InstructorCourseController::class, 'index']);
        Route::post('/courses', [InstructorCourseController::class, 'store']);
        Route::get('/courses/{id}', [InstructorCourseController::class, 'show'])->whereNumber('id');
        Route::put('/courses/{id}', [InstructorCourseController::class, 'update'])->whereNumber('id');
        Route::patch('/courses/{id}/publish', [InstructorCourseController::class, 'publish'])->whereNumber('id');
        Route::delete('/courses/{id}', [InstructorCourseController::class, 'destroy'])->whereNumber('id');

        Route::get('/courses/{courseId}/lessons', [InstructorLessonController::class, 'index'])->whereNumber('courseId');
        Route::post('/courses/{courseId}/lessons', [InstructorLessonController::class, 'store'])->whereNumber('courseId');
        Route::patch('/courses/{courseId}/lessons/reorder', [InstructorLessonController::class, 'reorder'])->whereNumber('courseId');
        Route::get('/lessons/{id}', [InstructorLessonController::class, 'show'])->whereNumber('id');
        Route::put('/lessons/{id}', [InstructorLessonController::class, 'update'])->whereNumber('id');
        Route::patch('/lessons/{id}/publish', [InstructorLessonController::class, 'publish'])->whereNumber('id');
        Route::delete('/lessons/{id}', [InstructorLessonController::class, 'destroy'])->whereNumber('id');

        Route::get('/assessments', [InstructorAssessmentController::class, 'index']);
        Route::post('/assessments', [InstructorAssessmentController::class, 'store']);
        Route::get('/assessments/{id}', [InstructorAssessmentController::class, 'show'])->whereNumber('id');
        Route::put('/assessments/{id}', [InstructorAssessmentController::class, 'update'])->whereNumber('id');
        Route::delete('/assessments/{id}', [InstructorAssessmentController::class, 'destroy'])->whereNumber('id');
        Route::patch('/assessments/{id}/publish', [InstructorAssessmentController::class, 'publish'])->whereNumber('id');
    });
