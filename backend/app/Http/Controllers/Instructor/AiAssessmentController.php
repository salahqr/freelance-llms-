<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\GenerateAssessmentRequest;
use App\Models\Course;
use App\Services\AI\AiUnavailableException;
use App\Services\AI\AssessmentGeneratorService;
use App\Services\Instructor\InstructorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * AI Assessment Generator. Returns UNSAVED drafts built from the lesson's content.
 * The instructor edits them and saves them with POST /api/instructor/assessments
 * (created_by_ai = true, unpublished). Nothing is published automatically.
 */
class AiAssessmentController extends Controller
{
    public function __construct(
        private readonly InstructorService $instructor,
        private readonly AssessmentGeneratorService $generator,
    ) {}

    /** Source picker: the instructor's courses with their lessons (titles only). */
    public function sources(Request $request): JsonResponse
    {
        $courses = $this->instructor->courses($request->user())
            ->with(['lessons' => fn ($q) => $q->orderBy('position')->select(['id', 'course_id', 'title', 'position', 'is_published'])])
            ->orderBy('title')->get(['id', 'title', 'is_published']);

        return response()->json([
            'success' => true,
            'data' => [
                'courses' => $courses->map(fn (Course $c) => [
                    'id' => $c->id,
                    'title' => $c->title,
                    'is_published' => (bool) $c->is_published,
                    'lessons' => $c->lessons->map(fn ($l) => [
                        'id' => $l->id,
                        'title' => $l->title,
                        'position' => $l->position,
                        'is_published' => (bool) $l->is_published,
                    ])->values()->all(),
                ])->values()->all(),
            ],
        ]);
    }

    /** The lesson content that will be analysed (shown next to the generator). */
    public function lesson(Request $request, int $id): JsonResponse
    {
        $lesson = $this->instructor->findLesson($request->user(), $id);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $lesson->id,
                'course_id' => $lesson->course_id,
                'title' => $lesson->title,
                'content' => (string) $lesson->content,
                'analysed_characters' => mb_strlen((string) ($lesson->extracted_content ?: $lesson->content)),
            ],
        ]);
    }

    public function generate(GenerateAssessmentRequest $request): JsonResponse
    {
        // "both" makes two Gemini calls, each up to 60 seconds.
        set_time_limit(180);

        $data = $request->validated();
        $lesson = $this->instructor->findLesson($request->user(), (int) $data['lesson_id']);

        try {
            $drafts = $this->generator->generate($lesson, [
                'type' => $data['type'],
                'difficulty' => $data['difficulty'],
                'question_count' => $data['question_count'] ?? 5,
                'question_types' => $data['question_types'] ?? ['mcq', 'true_false', 'short_answer'],
                'instructions' => $data['instructions'] ?? null,
            ]);
        } catch (AiUnavailableException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }

        return response()->json([
            'success' => true,
            'data' => array_merge($drafts, [
                'source' => [
                    'lesson_id' => $lesson->id,
                    'title' => $lesson->title,
                    'analysed_characters' => mb_strlen((string) ($lesson->extracted_content ?: $lesson->content)),
                ],
            ]),
        ]);
    }
}
