<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\LessonRequest;
use App\Models\AiConversation;
use App\Models\Assessment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\Submission;
use App\Services\Instructor\InstructorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LessonController extends Controller
{
    private const MAX_FILE_BYTES = 10 * 1024 * 1024;

    private const FILE_TYPES = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xlsx', 'png', 'jpg', 'jpeg'];

    public function __construct(private readonly InstructorService $instructor) {}

    /** Lessons of one course in their order. */
    public function index(Request $request, int $courseId): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $courseId);

        return response()->json([
            'success' => true,
            'data' => ['lessons' => Lesson::query()->where('course_id', $course->id)->withCount('assessments')->orderBy('position')->get()],
        ]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $lesson = $this->instructor->findLesson($request->user(), $id);

        return response()->json([
            'success' => true,
            'data' => array_merge($lesson->toArray(), [
                'course' => ['id' => $lesson->course->id, 'title' => $lesson->course->title],
                'assessments' => $lesson->assessments()->orderBy('id')->get()->map(fn (Assessment $a) => $this->instructor->assessmentRow($a))->all(),
            ]),
        ]);
    }

    /** A new lesson is added at the end of the course. */
    public function store(LessonRequest $request, int $courseId): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $courseId);
        $data = $request->validated();

        $lesson = new Lesson($this->fields($data, $course->id));
        $lesson->course_id = $course->id;
        $lesson->position = (int) Lesson::query()->where('course_id', $course->id)->max('position') + 1;
        $lesson->is_published = (bool) ($data['is_published'] ?? false);
        $lesson->save();

        return response()->json(['success' => true, 'data' => $lesson->fresh()], 201);
    }

    public function update(LessonRequest $request, int $id): JsonResponse
    {
        $lesson = $this->instructor->findLesson($request->user(), $id);
        $data = $request->validated();

        $lesson->fill($this->fields($data, $lesson->course_id, $lesson->attachments ?? []));
        if (array_key_exists('is_published', $data)) {
            $lesson->is_published = (bool) $data['is_published'];
        }
        $lesson->save();

        return response()->json(['success' => true, 'data' => $lesson->fresh()]);
    }

    public function publish(Request $request, int $id): JsonResponse
    {
        $lesson = $this->instructor->findLesson($request->user(), $id);
        $data = $request->validate(['is_published' => ['sometimes', 'boolean']]);
        $lesson->update(['is_published' => (bool) ($data['is_published'] ?? true)]);

        return response()->json(['success' => true, 'data' => $lesson->fresh()]);
    }

    /** order = every lesson id of the course, in the new order. */
    public function reorder(Request $request, int $courseId): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $courseId);
        $data = $request->validate(['order' => ['required', 'array'], 'order.*' => ['integer']]);

        $ids = Lesson::query()->where('course_id', $course->id)->pluck('id')->sort()->values()->all();
        $order = array_map('intval', $data['order']);
        $sorted = $order;
        sort($sorted);

        if ($sorted !== $ids) {
            throw ValidationException::withMessages(['order' => 'The order must contain every lesson of the course exactly once.']);
        }

        DB::transaction(function () use ($order) {
            foreach ($order as $index => $lessonId) {
                Lesson::query()->whereKey($lessonId)->update(['position' => $index + 1]);
            }
        });

        return response()->json([
            'success' => true,
            'data' => Lesson::query()->where('course_id', $course->id)->orderBy('position')->get(),
        ]);
    }

    /**
     * A lesson whose assessments already have student work is kept (unpublish it instead).
     * Otherwise its assessments and progress rows are removed first (no DB cascade).
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $lesson = $this->instructor->findLesson($request->user(), $id);
        $assessmentIds = Assessment::query()->where('lesson_id', $lesson->id)->pluck('id');

        abort_if(
            Submission::query()->whereIn('assessment_id', $assessmentIds)->exists(),
            409,
            'This lesson has assessments with student submissions and cannot be deleted. Unpublish it instead.',
        );

        DB::transaction(function () use ($lesson, $assessmentIds) {
            Assessment::query()->whereIn('id', $assessmentIds)->delete();
            LessonProgress::query()->where('lesson_id', $lesson->id)->delete();
            AiConversation::query()->where('lesson_id', $lesson->id)->update(['lesson_id' => null]);
            $lesson->delete();

            // Close the gap in the positions.
            Lesson::query()->where('course_id', $lesson->course_id)->orderBy('position')->get()
                ->each(fn (Lesson $l, int $i) => $l->update(['position' => $i + 1]));
        });

        return response()->json(['success' => true, 'message' => 'Lesson deleted successfully.']);
    }

    private function fields(array $data, int $courseId, array $currentAttachments = []): array
    {
        return [
            'title' => trim($data['title']),
            'content' => $data['content'],
            // Plain text of the lesson, used as context by the AI features.
            'extracted_content' => trim(preg_replace('/\s+/', ' ', str_replace(['#', '*', '`', '>'], ' ', $data['content']))),
            'video_url' => $data['video_url'] ?? null,
            'duration_seconds' => (int) $data['duration_seconds'],
            'attachments' => $this->attachments($data['attachments'] ?? [], $courseId, $currentAttachments),
        ];
    }

    /** Keeps the files the instructor did not remove and stores the new ones on the public disk. */
    private function attachments(array $items, int $courseId, array $current): array
    {
        $currentPaths = collect($current)->pluck('path')->filter()->all();
        $result = [];

        foreach ($items as $i => $item) {
            if (empty($item['data'])) {
                // An existing file: only paths that already belong to this lesson are accepted.
                if (! empty($item['path']) && in_array($item['path'], $currentPaths, true)) {
                    $result[] = collect($item)->only(['name', 'size', 'type', 'path'])->all();
                }

                continue;
            }

            $result[] = $this->storeFile($item, $courseId, $i);
        }

        // Delete stored files the instructor removed.
        $kept = collect($result)->pluck('path')->all();
        foreach (array_diff($currentPaths, $kept) as $path) {
            Storage::disk('public')->delete($path);
        }

        return $result;
    }

    private function storeFile(array $item, int $courseId, int $index): array
    {
        $extension = strtolower(pathinfo($item['name'], PATHINFO_EXTENSION));
        $bytes = preg_match('/^data:[^;]*;base64,(.+)$/s', $item['data'], $m) ? base64_decode($m[1], true) : false;

        if (! in_array($extension, self::FILE_TYPES, true)) {
            throw ValidationException::withMessages(["attachments.$index" => 'Allowed files: PDF, Word, PowerPoint, Excel, PNG or JPG.']);
        }
        if ($bytes === false || strlen($bytes) > self::MAX_FILE_BYTES) {
            throw ValidationException::withMessages(["attachments.$index" => 'Each file must be 10 MB or smaller.']);
        }

        $path = "lessons/{$courseId}/".Str::random(16).'.'.$extension;
        Storage::disk('public')->put($path, $bytes);

        return [
            'name' => Str::limit(basename($item['name']), 200, ''),
            'size' => strlen($bytes),
            'type' => $item['type'] ?? null,
            'path' => $path,
        ];
    }
}
