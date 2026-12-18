<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Services\AI\AiUnavailableException;
use App\Services\AI\GradingAssistantService;
use App\Services\Instructor\InstructorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * AI-assisted grading. Gemini SUGGESTS a grade and feedback for a submission.
 * Only ai_suggested_grade / ai_feedback are saved: the final grade, the status and what the
 * student sees are set by the instructor's manual grading (approval) endpoint, never here.
 */
class AiGradingController extends Controller
{
    public function __construct(
        private readonly InstructorService $instructor,
        private readonly GradingAssistantService $gradingAssistant,
    ) {}

    public function suggest(Request $request, int $id): JsonResponse
    {
        $submission = $this->instructor->findSubmission($request->user(), $id);

        try {
            $suggestion = $this->gradingAssistant->suggest($submission, $submission->assessment);
        } catch (AiUnavailableException $e) {
            return response()->json(['message' => $e->getMessage()], 503);
        }

        $submission->update([
            'ai_suggested_grade' => $suggestion['grade'],
            'ai_feedback' => $suggestion['feedback'],
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'ai_suggested_grade' => $suggestion['grade'],
                'ai_feedback' => $suggestion['feedback'],
            ],
        ]);
    }
}
