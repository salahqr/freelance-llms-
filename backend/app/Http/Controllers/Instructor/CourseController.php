<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\CourseRequest;
use App\Http\Resources\Public\CourseResource;
use App\Models\AiConversation;
use App\Models\Assessment;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Submission;
use App\Services\Instructor\InstructorService;
use App\Services\Public\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CourseController extends Controller
{
    private const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

    private const IMAGE_TYPES = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];

    public function __construct(
        private readonly InstructorService $instructor,
        private readonly CatalogService $catalog,
    ) {}

    /** The instructor's own courses (drafts included), newest first. */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:published,draft'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = $this->catalog->withCourseStats($this->instructor->courses($request->user()))
            ->withCount('lessons as all_lessons_count')
            ->orderByDesc('updated_at')->orderByDesc('id');

        if (! empty($filters['search'])) {
            CatalogService::whereLike($query, 'title', CatalogService::likeTerm(trim($filters['search'])));
        }
        if (! empty($filters['status'])) {
            $query->where('is_published', $filters['status'] === 'published');
        }

        $page = $query->paginate($filters['per_page'] ?? 50);

        return response()->json([
            'success' => true,
            'data' => [
                'courses' => collect($page->items())->map(fn (Course $c) => $this->courseRow($c))->all(),
                'meta' => $this->instructor->meta($page),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    /** Course management page: course, ordered lessons, assessments and enrolled students. */
    public function show(Request $request, int $id): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $id);
        $course = $this->catalog->withCourseStats(Course::query())->withCount('lessons as all_lessons_count')->find($course->id);

        $lessons = Lesson::query()->where('course_id', $course->id)->withCount('assessments')->orderBy('position')->get();
        $assessments = Assessment::query()->whereIn('lesson_id', $lessons->pluck('id'))->with('lesson.course')
            ->withCount(['submissions' => fn ($q) => $q->where('status', '!=', 'in_progress')])
            ->orderBy('id')->get();
        $enrollments = Enrollment::query()->where('course_id', $course->id)->where('status', '!=', 'cancelled')
            ->with('student')->orderByDesc('enrolled_at')->get();

        return response()->json([
            'success' => true,
            'data' => array_merge($this->courseRow($course), [
                'lessons' => $lessons->map(fn (Lesson $l) => array_merge($l->toArray(), ['assessments_count' => $l->assessments_count]))->all(),
                'assessments' => $assessments->map(fn (Assessment $a) => array_merge(
                    $this->instructor->assessmentRow($a),
                    ['submissions_count' => $a->submissions_count],
                ))->all(),
                'students' => $enrollments->map(fn (Enrollment $e) => [
                    'enrollment_id' => $e->id,
                    'enrolled_at' => $e->enrolled_at?->toIso8601String(),
                    'status' => $e->status,
                    'student' => $this->instructor->userSummary($e->student),
                    'progress' => $this->instructor->progress($e),
                ])->all(),
            ]),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function store(CourseRequest $request): JsonResponse
    {
        $data = $request->validated();

        // teacher_id always comes from the signed-in instructor, never from the form.
        $course = new Course([
            'teacher_id' => $request->user()->id,
            'title' => trim($data['title']),
            'description' => $data['description'],
            'learning_outcomes' => $data['learning_outcomes'] ?? null,
            'level' => $data['level'],
            'price' => $data['price'],
            'is_published' => false, // a new course has no lessons yet, so it starts as a draft
        ]);
        $course->thumbnail = $this->thumbnail($data['thumbnail'] ?? null, null, $request->user()->id) ?? 'preset:1';
        $course->save();

        return response()->json(['success' => true, 'data' => $this->freshRow($course)], 201);
    }

    public function update(CourseRequest $request, int $id): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $id);
        $data = $request->validated();

        $course->fill([
            'title' => trim($data['title']),
            'description' => $data['description'],
            'learning_outcomes' => $data['learning_outcomes'] ?? null,
            'level' => $data['level'],
            'price' => $data['price'],
        ]);
        $course->thumbnail = $this->thumbnail($data['thumbnail'] ?? null, $course->thumbnail, $request->user()->id) ?? $course->thumbnail;

        if (array_key_exists('is_published', $data)) {
            $this->checkCanPublish($course, (bool) $data['is_published']);
            $course->is_published = (bool) $data['is_published'];
        }

        $course->save();

        return response()->json(['success' => true, 'data' => $this->freshRow($course)]);
    }

    /** The frontend sends {is_published: true|false}; without a body it publishes. */
    public function publish(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['is_published' => ['sometimes', 'boolean']]);

        return $this->setPublished($request, $id, (bool) ($data['is_published'] ?? true));
    }

    public function unpublish(Request $request, int $id): JsonResponse
    {
        return $this->setPublished($request, $id, false);
    }

    /**
     * A course with enrollments or payments is history (grades, receipts): it is never deleted, only unpublished.
     * A course without students is deleted with its lessons and assessments (no DB cascade, so children first).
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $id);

        $hasHistory = Enrollment::query()->where('course_id', $course->id)->exists()
            || Payment::query()->where('course_id', $course->id)->exists();
        abort_if($hasHistory, 409, 'Courses with enrolled students or payments cannot be deleted. Unpublish it instead.');

        DB::transaction(function () use ($course) {
            $lessonIds = Lesson::query()->where('course_id', $course->id)->pluck('id');
            $assessmentIds = Assessment::query()->whereIn('lesson_id', $lessonIds)->pluck('id');

            Submission::query()->whereIn('assessment_id', $assessmentIds)->delete();
            Assessment::query()->whereIn('id', $assessmentIds)->delete();
            AiConversation::query()->whereIn('lesson_id', $lessonIds)->update(['lesson_id' => null]);
            Lesson::query()->whereIn('id', $lessonIds)->delete();
            $course->reviews()->delete();
            $course->delete();
        });

        return response()->json(['success' => true, 'message' => 'Course deleted successfully.']);
    }

    private function setPublished(Request $request, int $id, bool $published): JsonResponse
    {
        $course = $this->instructor->findCourse($request->user(), $id);
        $this->checkCanPublish($course, $published);
        $course->update(['is_published' => $published]);

        return response()->json(['success' => true, 'data' => $this->freshRow($course)]);
    }

    /** Students would see an empty course, so at least one published lesson is required. */
    private function checkCanPublish(Course $course, bool $published): void
    {
        if ($published && ! Lesson::query()->where('course_id', $course->id)->where('is_published', true)->exists()) {
            throw ValidationException::withMessages(['is_published' => 'Publish at least one lesson before publishing the course.']);
        }
    }

    private function courseRow(Course $course): array
    {
        return array_merge((new CourseResource($course))->resolve(), [
            'all_lessons_count' => (int) $course->all_lessons_count,
            'stats' => $this->instructor->courseStats($course),
        ]);
    }

    private function freshRow(Course $course): array
    {
        return $this->courseRow($this->catalog->withCourseStats(Course::query())
            ->withCount('lessons as all_lessons_count')->find($course->id));
    }

    /** Same rules as the profile picture: preset, unchanged value, or a PNG/JPG/WEBP data URL up to 2 MB. */
    private function thumbnail(?string $value, ?string $current, int $instructorId): ?string
    {
        if ($value === null || $value === '' || $value === $current || preg_match('/^preset:[1-8]$/', $value)) {
            return $value ?: null;
        }

        if (! preg_match('/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+\/=]+)$/', $value, $m)) {
            throw ValidationException::withMessages(['thumbnail' => 'Choose a PNG, JPG or WEBP image.']);
        }

        $bytes = base64_decode($m[2], true);
        $info = $bytes !== false ? @getimagesizefromstring($bytes) : false;

        if ($bytes === false || strlen($bytes) > self::MAX_IMAGE_BYTES || ! $info || ! isset(self::IMAGE_TYPES[$info['mime']])) {
            throw ValidationException::withMessages(['thumbnail' => 'The image must be a PNG, JPG or WEBP file up to 2 MB.']);
        }

        $path = 'thumbnails/'.$instructorId.'-'.Str::random(12).'.'.self::IMAGE_TYPES[$info['mime']];
        Storage::disk('public')->put($path, $bytes);

        if ($current && str_starts_with($current, '/storage/thumbnails/')) {
            Storage::disk('public')->delete(Str::after($current, '/storage/'));
        }

        return '/storage/'.$path;
    }
}
