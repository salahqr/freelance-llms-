<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'type' => ['nullable', 'in:course,instructor'],
            'rating' => ['nullable', 'integer', 'between:1,5'],
            'course_id' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:200'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);
        $teacherId = $request->user()->id;

        $courseReviews = DB::table('course_reviews as r')
            ->join('courses as c', 'c.id', '=', 'r.course_id')
            ->join('users as s', 's.id', '=', 'r.student_id')
            ->where('c.teacher_id', $teacherId)
            ->selectRaw("'course' as kind, r.id, r.rating, r.comment, r.created_at, s.name as student_name, c.id as course_id, c.title as course_title");

        $instructorReviews = DB::table('instructor_reviews as r')
            ->join('users as s', 's.id', '=', 'r.student_id')
            ->where('r.teacher_id', $teacherId)
            ->selectRaw("'instructor' as kind, r.id, r.rating, r.comment, r.created_at, s.name as student_name, NULL as course_id, NULL as course_title");

        $reviews = DB::query()->fromSub($courseReviews->unionAll($instructorReviews), 'reviews');
        $stats = (clone $reviews)->selectRaw('kind, rating, COUNT(*) as count')
            ->groupBy('kind', 'rating')->get();
        $counts = array_fill_keys(range(1, 5), 0);
        $totals = ['course' => 0, 'instructor' => 0];
        $sums = $totals;
        foreach ($stats as $stat) {
            $counts[$stat->rating] += $stat->count;
            $totals[$stat->kind] += $stat->count;
            $sums[$stat->kind] += $stat->rating * $stat->count;
        }

        foreach (['type' => 'kind', 'rating' => 'rating', 'course_id' => 'course_id'] as $filter => $column) {
            if (isset($filters[$filter])) {
                $reviews->where($column, $filters[$filter]);
            }
        }
        $search = trim($filters['search'] ?? '');
        if ($search !== '') {
            $reviews->where(function ($query) use ($search) {
                $query->where('student_name', 'like', "%{$search}%")
                    ->orWhere('comment', 'like', "%{$search}%");
            });
        }

        $page = $reviews->orderByDesc('created_at')->orderBy('kind')->orderByDesc('id')->paginate(6);

        return response()->json(['data' => [
            'reviews' => $page->items(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
                'total' => $page->total(),
            ],
            'courses' => DB::table('courses')->where('teacher_id', $teacherId)
                ->orderBy('title')->get(['id', 'title']),
            'summary' => [
                'course_rating' => $totals['course'] ? round($sums['course'] / $totals['course'], 1) : null,
                'instructor_rating' => $totals['instructor'] ? round($sums['instructor'] / $totals['instructor'], 1) : null,
                'total' => array_sum($totals),
                'distribution' => array_map(
                    fn ($stars) => ['stars' => $stars, 'count' => $counts[$stars]],
                    range(5, 1),
                ),
            ],
        ]]);
    }
}
