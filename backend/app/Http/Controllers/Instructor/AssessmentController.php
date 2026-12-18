<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Instructor\AssessmentRequest;
use App\Models\Assessment;
use App\Models\Submission;
use App\Services\Instructor\InstructorService;
use App\Services\Public\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AssessmentController extends Controller
{
    public function __construct(private readonly InstructorService $instructor) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'course_id' => ['nullable', 'integer'],
            'lesson_id' => ['nullable', 'integer'],
            'type' => ['nullable', 'in:quiz,assignment'],
            'status' => ['nullable', 'in:published,draft'],
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = $this->instructor->assessments($request->user())
            ->with('lesson.course')
            ->withCount(['submissions' => fn ($q) => $q->where('status', '!=', 'in_progress')])
            ->orderByDesc('updated_at')->orderByDesc('id');

        if (! empty($filters['course_id'])) {
            $query->whereHas('lesson', fn ($q) => $q->where('course_id', $filters['course_id']));
        }
        if (! empty($filters['lesson_id'])) {
            $query->where('lesson_id', $filters['lesson_id']);
        }
        if (! empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }
        if (! empty($filters['status'])) {
            $query->where('is_published', $filters['status'] === 'published');
        }
        if (! empty($filters['search'])) {
            CatalogService::whereLike($query, 'title', CatalogService::likeTerm(trim($filters['search'])));
        }

        $page = $query->paginate($filters['per_page'] ?? 10);

        return response()->json([
            'success' => true,
            'data' => [
                'assessments' => collect($page->items())->map(fn (Assessment $a) => array_merge(
                    $this->instructor->assessmentRow($a),
                    ['submissions_count' => $a->submissions_count],
                ))->all(),
                'meta' => $this->instructor->meta($page),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $assessment = $this->instructor->findAssessment($request->user(), $id);

        return response()->json(['success' => true, 'data' => $this->instructor->assessmentRow($assessment)])
            ->header('Cache-Control', 'no-store, private');
    }

    public function store(AssessmentRequest $request): JsonResponse
    {
        $data = $request->validated();
        $this->instructor->findLesson($request->user(), (int) $data['lesson_id']); // 404 unless it is the instructor's lesson

        $assessment = Assessment::create(array_merge($this->fields($data), [
            'created_by_ai' => (bool) ($data['created_by_ai'] ?? false),
            'is_published' => (bool) ($data['is_published'] ?? false),
        ]));

        return response()->json(['success' => true, 'data' => $this->instructor->assessmentRow($assessment->fresh())], 201);
    }

    public function update(AssessmentRequest $request, int $id): JsonResponse
    {
        $assessment = $this->instructor->findAssessment($request->user(), $id);
        $data = $request->validated();
        $this->instructor->findLesson($request->user(), (int) $data['lesson_id']);

        $assessment->fill($this->fields($data)); // created_by_ai keeps its original value
        if (array_key_exists('is_published', $data)) {
            $assessment->is_published = (bool) $data['is_published'];
        }
        $assessment->save();

        return response()->json(['success' => true, 'data' => $this->instructor->assessmentRow($assessment->fresh())]);
    }

    public function publish(Request $request, int $id): JsonResponse
    {
        $assessment = $this->instructor->findAssessment($request->user(), $id);
        $data = $request->validate(['is_published' => ['sometimes', 'boolean']]);
        $assessment->update(['is_published' => (bool) ($data['is_published'] ?? true)]);

        return response()->json(['success' => true, 'data' => $this->instructor->assessmentRow($assessment->fresh())]);
    }

    /** Submitted work is academic history: such an assessment can only be unpublished. */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $assessment = $this->instructor->findAssessment($request->user(), $id);
        $submissions = Submission::query()->where('assessment_id', $assessment->id);

        abort_if(
            (clone $submissions)->where('status', '!=', 'in_progress')->exists(),
            409,
            'Assessments with submissions cannot be deleted. Unpublish it instead.',
        );

        DB::transaction(function () use ($assessment, $submissions) {
            $submissions->delete(); // unfinished attempts only
            $assessment->delete();
        });

        return response()->json(['success' => true, 'message' => 'Assessment deleted successfully.']);
    }

    /** Columns shared by create and update. A quiz's maximum grade is the total of its question marks. */
    private function fields(array $data): array
    {
        $isQuiz = $data['type'] === 'quiz';
        $questions = $isQuiz ? $this->questions($data['questions']) : null;

        return [
            'lesson_id' => (int) $data['lesson_id'],
            'type' => $data['type'],
            'title' => trim($data['title']),
            'description' => $data['description'] ?? null,
            'difficulty' => $data['difficulty'] ?? 'beginner',
            'questions' => $questions,
            'passing_score' => $data['passing_score'] ?? 60,
            'time_limit_minutes' => $isQuiz ? ($data['time_limit_minutes'] ?? null) : null,
            'requirements' => $isQuiz ? null : $data['requirements'],
            'deliverables' => $isQuiz ? null : ($data['deliverables'] ?? null),
            'evaluation_criteria' => $isQuiz ? null : ($data['evaluation_criteria'] ?? null),
            'model_answer' => $isQuiz ? null : ($data['model_answer'] ?? null),
            'due_date' => $data['due_date'] ?? null,
            'max_grade' => $isQuiz ? collect($questions)->sum('points') : $data['max_grade'],
        ];
    }

    /** Cleans the questions and gives each one an id (q1, q2, ...) if it has none. */
    private function questions(array $questions): array
    {
        return collect($questions)->values()->map(function (array $q, int $i) {
            $options = $q['type'] === 'true_false'
                ? ['True', 'False']
                : array_values(array_filter(array_map('trim', (array) ($q['options'] ?? [])), 'strlen'));

            return array_filter([
                'id' => $q['id'] ?? 'q'.($i + 1),
                'type' => $q['type'],
                'question' => trim($q['question']),
                'options' => $q['type'] === 'short_answer' ? [] : $options,
                'correct_answer' => isset($q['correct_answer']) ? trim((string) $q['correct_answer']) : null,
                'explanation' => $q['explanation'] ?? null,
                'keywords' => $q['keywords'] ?? null,
                'points' => (float) $q['points'],
            ], fn ($value) => $value !== null);
        })->all();
    }
}
