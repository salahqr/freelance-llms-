<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewFilterRequest;
use App\Http\Resources\Admin\AdminReviewResource;
use App\Models\CourseReview;
use App\Models\InstructorReview;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;

class ReviewController extends Controller
{
    public const TYPES = ['courses', 'instructors'];

    public function index(ReviewFilterRequest $request, string $type): JsonResponse
    {
        $filters = $request->validated();

        $filtered = $this->newQuery($type);
        $this->applyFilters($filtered, $type, $filters);

        $distribution = $this->distribution(clone $filtered);

        $this->applySort($filtered, $filters['sort_by'] ?? 'newest');
        $page = $filtered
            ->with($this->relations($type))
            ->paginate($filters['per_page'] ?? 10);

        return response()->json([
            'success' => true,
            'data' => [
                'reviews' => AdminReviewResource::collection($page->items())->resolve($request),
                'statistics' => $this->statistics(),
                'distribution' => $distribution,
                'meta' => [
                    'current_page' => $page->currentPage(),
                    'last_page' => $page->lastPage(),
                    'per_page' => $page->perPage(),
                    'total' => $page->total(),
                    'from' => $page->firstItem(),
                    'to' => $page->lastItem(),
                ],
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function show(string $type, int $id): JsonResponse
    {
        $review = $this->findReview($type, $id)->load($this->relations($type));

        return response()->json([
            'success' => true,
            'data' => (new AdminReviewResource($review))->resolve(),
        ])->header('Cache-Control', 'no-store, private');
    }

    public function destroy(string $type, int $id): JsonResponse
    {
        $this->findReview($type, $id)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Review deleted successfully.',
        ]);
    }

    private function newQuery(string $type): Builder
    {
        return $type === 'courses' ? CourseReview::query() : InstructorReview::query();
    }

    private function relations(string $type): array
    {
        return $type === 'courses'
            ? ['student:id,name,avatar', 'course:id,title,thumbnail']
            : ['student:id,name,avatar', 'teacher:id,name,avatar'];
    }

    private function findReview(string $type, int $id): Model
    {
        $review = $this->newQuery($type)->find($id);

        abort_if(! $review, 404, 'Review not found.');

        return $review;
    }

    private function applyFilters(Builder $query, string $type, array $filters): void
    {
        if (! empty($filters['search'])) {
            $term = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $filters['search']).'%';
            $like = "LIKE ? ESCAPE '!'";
            $related = $type === 'courses' ? ['course', 'title'] : ['teacher', 'name'];

            $query->where(function (Builder $q) use ($term, $like, $related) {
                $q->whereRaw("comment {$like}", [$term])
                    ->orWhereHas('student', fn (Builder $s) => $s->whereRaw("name {$like}", [$term]))
                    ->orWhereHas($related[0], fn (Builder $r) => $r->whereRaw("{$related[1]} {$like}", [$term]));
            });
        }

        if (! empty($filters['rating'])) {
            $query->where('rating', (int) $filters['rating']);
        }

        if (! empty($filters['start_date'])) {
            $query->where('created_at', '>=', $filters['start_date'].' 00:00:00');
        }

        if (! empty($filters['end_date'])) {
            $query->where('created_at', '<=', $filters['end_date'].' 23:59:59');
        }
    }

    private function applySort(Builder $query, string $sortBy): void
    {
        match ($sortBy) {
            'oldest' => $query->orderBy('created_at')->orderBy('id'),
            'highest' => $query->orderByDesc('rating')->orderByDesc('created_at')->orderByDesc('id'),
            'lowest' => $query->orderBy('rating')->orderByDesc('created_at')->orderByDesc('id'),
            default => $query->orderByDesc('created_at')->orderByDesc('id'),
        };
    }

    private function distribution(Builder $query): array
    {
        $counts = $query
            ->selectRaw('rating, COUNT(*) as total')
            ->groupBy('rating')
            ->pluck('total', 'rating');

        $total = (int) $counts->sum();
        $sum = $counts->reduce(fn ($carry, $count, $rating) => $carry + $rating * $count, 0);

        return [
            'total' => $total,
            'average' => $total ? round($sum / $total, 2) : null,
            'ratings' => array_map(fn ($rating) => [
                'rating' => $rating,
                'count' => (int) ($counts[$rating] ?? 0),
                'percentage' => $total ? round(($counts[$rating] ?? 0) / $total * 100, 1) : 0.0,
            ], [5, 4, 3, 2, 1]),
        ];
    }

    private function statistics(): array
    {
        $course = CourseReview::query()->selectRaw('COUNT(*) as total, COALESCE(SUM(rating), 0) as rating_sum')->toBase()->first();
        $instructor = InstructorReview::query()->selectRaw('COUNT(*) as total, COALESCE(SUM(rating), 0) as rating_sum')->toBase()->first();

        $total = (int) $course->total + (int) $instructor->total;
        $sum = (int) $course->rating_sum + (int) $instructor->rating_sum;

        return [
            'total_reviews' => $total,
            'average_rating' => $total ? round($sum / $total, 2) : null,
            'course_reviews' => (int) $course->total,
            'instructor_reviews' => (int) $instructor->total,
        ];
    }
}
