<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Http\Resources\Public\CourseResource;
use App\Models\LessonProgress;
use App\Models\Submission;
use App\Services\Public\CatalogService;
use App\Services\Student\LearningService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class DashboardController extends Controller
{
    public function __construct(
        private readonly LearningService $learning,
        private readonly CatalogService $catalog,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $student = $request->user();
        $enrollments = $this->learning->enrollmentCards($student);
        $doneLessons = $enrollments->sum(fn ($e) => $e['progress']['completed_lessons']);
        $allLessons = $enrollments->sum(fn ($e) => $e['progress']['total_lessons']);

        $submissions = Submission::query()->where('student_id', $student->id)->with('assessment')->get()->keyBy('assessment_id');
        $assessments = $this->learning->assessments($student)->get()
            ->map(fn ($a) => $this->learning->assessmentRow($a, $submissions->get($a->id)));
        $pending = $assessments->whereIn('status', ['not_started', 'in_progress', 'returned'])
            ->sortBy(fn ($a) => $a['due_date'] ?? '9999')->values();

        $graded = $submissions->where('status', 'graded')->filter(fn ($s) => $s->assessment)->sortByDesc('graded_at');
        $scores = $graded->map(fn ($s) => $this->learning->scorePercent($s))->filter(fn ($p) => $p !== null);

        $recommendations = $this->catalog->withCourseStats($this->catalog->visibleCourses())
            ->whereNotIn('courses.id', $enrollments->pluck('course_id'))
            ->orderByDesc('reviews_avg_rating')->orderByDesc('courses.id')->limit(3)->get();

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => [
                    'enrolled_courses' => $enrollments->count(),
                    'in_progress_courses' => $enrollments->where('status', 'active')->count(),
                    'completed_courses' => $enrollments->where('status', 'completed')->count(),
                    'pending_assessments' => $pending->count(),
                    'average_score' => $scores->isNotEmpty() ? (int) round($scores->avg()) : null,
                    'overall_percent' => $allLessons ? (int) round($doneLessons / $allLessons * 100) : 0,
                    'completed_lessons' => $doneLessons,
                    'total_lessons' => $allLessons,
                ],
                'continue_learning' => $enrollments->where('status', 'active')
                    ->sortByDesc(fn ($e) => $e['progress']['percent'])->take(3)->values(),
                'upcoming_assessments' => $pending->take(4)->values(),
                'recommendations' => CourseResource::collection($recommendations)->resolve($request),
                'activity' => $this->learning->weeklyActivity($student),
                'recent_lessons' => $this->recentLessons($enrollments),

                'scores' => $graded->take(6)->map(fn ($s) => [
                    'id' => $s->id,
                    'title' => $s->assessment->title,
                    'type' => $s->assessment->type,
                    'percent' => $this->learning->scorePercent($s),
                ])->values(),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    private function recentLessons(Collection $enrollments): Collection
    {
        return LessonProgress::query()
            ->whereIn('enrollment_id', $enrollments->pluck('id'))
            ->where('is_completed', true)
            ->with('lesson:id,course_id,title', 'lesson.course:id,title')
            ->orderByDesc('completed_at')->limit(5)->get()
            ->filter(fn ($p) => $p->lesson)
            ->map(fn ($p) => [
                'id' => $p->id,
                'completed_at' => $p->completed_at?->toIso8601String(),
                'lesson' => ['id' => $p->lesson->id, 'title' => $p->lesson->title],
                'course' => ['id' => $p->lesson->course_id, 'title' => $p->lesson->course?->title],
            ])->values();
    }
}
