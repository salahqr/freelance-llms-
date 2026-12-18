<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\LessonProgressRequest;
use App\Http\Resources\Public\CourseResource;
use App\Models\Assessment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Submission;
use App\Services\Public\CatalogService;
use App\Services\Student\LearningService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LearningController extends Controller
{
    public function __construct(
        private readonly LearningService $learning,
        private readonly CatalogService $catalog,
    ) {}

    /** The course player: full published lessons, the student's progress and each lesson's assessments. */
    public function show(Request $request, int $courseId): JsonResponse
    {
        $student = $request->user();
        $course = $this->catalog->withCourseStats(Course::query())->find($courseId);

        abort_if(! $course, 404, 'Course not found.');

        $enrollment = $this->learning->enrollmentFor($student, $course->id);
        abort_if(! $enrollment, 403, 'You must be enrolled in this course to access its lessons.');

        $lessons = Lesson::query()->where('course_id', $course->id)->where('is_published', true)->orderBy('position')->get();
        $progress = LessonProgress::query()->where('enrollment_id', $enrollment->id)->get()->keyBy('lesson_id');
        $assessments = Assessment::query()->whereIn('lesson_id', $lessons->pluck('id'))->where('is_published', true)
            ->with('lesson:id,course_id,title,position', 'lesson.course:id,title,teacher_id')->get()->groupBy('lesson_id');
        $submissions = Submission::query()->where('student_id', $student->id)
            ->whereIn('assessment_id', $assessments->flatten()->pluck('id'))->get()->keyBy('assessment_id');

        return response()->json([
            'success' => true,
            'data' => [
                'course' => (new CourseResource($course))->resolve($request),
                'enrollment' => $this->enrollment($enrollment),
                'lessons' => $lessons->map(fn (Lesson $lesson) => [
                    'id' => $lesson->id,
                    'course_id' => $lesson->course_id,
                    'title' => $lesson->title,
                    'content' => $lesson->content,
                    'video_url' => $lesson->video_url,
                    'attachments' => $lesson->attachments,
                    'duration_seconds' => (int) $lesson->duration_seconds,
                    'position' => (int) $lesson->position,
                    'is_completed' => (bool) $progress->get($lesson->id)?->is_completed,
                    'watched_seconds' => (int) ($progress->get($lesson->id)?->watched_seconds ?? 0),
                    'assessments' => ($assessments->get($lesson->id) ?? collect())
                        ->map(fn ($a) => $this->learning->assessmentRow($a, $submissions->get($a->id)))->values(),
                ])->values(),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    /** Saves how far the video was watched. Never goes backwards, never past the lesson length. */
    public function progress(LessonProgressRequest $request, int $lessonId): JsonResponse
    {
        [$lesson, $enrollment] = $this->lessonForStudent($request, $lessonId);

        $seconds = min((int) $request->integer('watched_seconds'), max(0, (int) $lesson->duration_seconds));
        $row = LessonProgress::query()->firstOrNew(['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);

        if (! $row->exists) {
            $row->fill(['watched_seconds' => 0, 'is_completed' => false, 'completed_at' => null]);
        }

        $row->watched_seconds = max((int) $row->watched_seconds, $seconds);
        $row->save();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $row->id,
                'enrollment_id' => $row->enrollment_id,
                'lesson_id' => $row->lesson_id,
                'watched_seconds' => (int) $row->watched_seconds,
                'is_completed' => (bool) $row->is_completed,
                'completed_at' => $row->completed_at?->toIso8601String(),
            ],
        ]);
    }

    public function complete(Request $request, int $lessonId): JsonResponse
    {
        [$lesson, $enrollment] = $this->lessonForStudent($request, $lessonId);

        $row = LessonProgress::query()->firstOrNew(['enrollment_id' => $enrollment->id, 'lesson_id' => $lesson->id]);

        if (! $row->is_completed) {
            $row->fill([
                'is_completed' => true,
                'completed_at' => now(),
                'watched_seconds' => max((int) $row->watched_seconds, (int) $lesson->duration_seconds),
            ])->save();
        }

        $progress = $this->learning->refreshCompletion($enrollment);

        return response()->json([
            'success' => true,
            'data' => [
                'lesson_id' => $lesson->id,
                'is_completed' => true,
                'progress' => $progress,
                'enrollment_status' => $enrollment->refresh()->status,
            ],
        ]);
    }

    /** @return array{0: Lesson, 1: Enrollment} */
    private function lessonForStudent(Request $request, int $lessonId): array
    {
        $lesson = Lesson::query()->where('is_published', true)->find($lessonId);
        abort_if(! $lesson, 404, 'Lesson not found.');

        $enrollment = $this->learning->enrollmentFor($request->user(), $lesson->course_id);
        abort_if(! $enrollment, 403, 'You must be enrolled in this course.');

        return [$lesson, $enrollment];
    }

    private function enrollment(Enrollment $enrollment): array
    {
        return [
            'id' => $enrollment->id,
            'course_id' => $enrollment->course_id,
            'status' => $enrollment->status,
            'enrolled_at' => $enrollment->enrolled_at?->toIso8601String(),
            'completed_at' => $enrollment->completed_at?->toIso8601String(),
            'progress' => $this->learning->progress($enrollment),
        ];
    }
}
