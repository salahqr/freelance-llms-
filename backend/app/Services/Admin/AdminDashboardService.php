<?php

namespace App\Services\Admin;

use App\Models\Course;
use App\Models\CourseReview;
use App\Models\Enrollment;
use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AdminDashboardService
{
    public const PERIODS = ['last_7_days', 'last_30_days', 'last_3_months', 'last_6_months', 'this_year', 'all_time', 'custom'];

    public const GROUPS = ['day', 'week', 'month'];

    public const SORTS = ['enrollments', 'revenue', 'rating', 'completion'];

    public const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'];

    public const DEFAULT_PERIOD = 'last_6_months';

    public const DEFAULT_CURRENCY = 'JOD';

    private const ENROLLED_AT = 'COALESCE(enrolled_at, created_at)';

    public function getDashboard(array $filters): array
    {
        $range = $this->resolveDateRange(
            $filters['period'] ?? self::DEFAULT_PERIOD,
            $filters['start_date'] ?? null,
            $filters['end_date'] ?? null,
            $filters['group_by'] ?? null,
        );
        $currency = strtoupper($filters['currency'] ?? self::DEFAULT_CURRENCY);
        $limit = (int) ($filters['limit'] ?? 5);

        $revenueSeries = $this->getRevenueOverview($range, $currency);
        $userSeries = $this->getUserGrowth($range);
        $enrollmentSeries = $this->getEnrollmentTrends($range);
        $courseSeries = $this->bucketise($range, $this->dailyCounts(Course::query(), 'created_at', $range), ['courses']);

        return [
            'statistics' => $this->getDashboardStatistics($range, $currency, [
                'users' => array_map(fn ($p) => $p['students'] + $p['instructors'] + $p['admins'], $userSeries),
                'revenue' => array_column($revenueSeries, 'revenue'),
                'courses' => array_column($courseSeries, 'courses'),
                'enrollments' => array_column($enrollmentSeries, 'enrollments'),
                'students' => array_column($userSeries, 'students'),
                'instructors' => array_column($userSeries, 'instructors'),
            ]),
            'charts' => [
                'revenue_overview' => $revenueSeries,
                'user_growth' => array_map(fn ($p) => array_diff_key($p, ['admins' => 0]), $userSeries),
                'enrollment_trends' => $enrollmentSeries,
                'courses_by_level' => $this->getCoursesByLevel(),
            ],
            'top_courses' => $this->getTopCourses($range, $currency, $filters['sort_by'] ?? 'enrollments', $limit),
            'pending_instructors' => $this->getPendingInstructors($limit),
            'recent_transactions' => $this->getRecentTransactions($range, $limit),
            'meta' => $this->meta($range, $currency, $filters['sort_by'] ?? 'enrollments'),
        ];
    }

    public function getTopCoursesFor(array $filters): array
    {
        $range = $this->resolveDateRange(
            $filters['period'] ?? self::DEFAULT_PERIOD,
            $filters['start_date'] ?? null,
            $filters['end_date'] ?? null,
            $filters['group_by'] ?? null,
        );
        $currency = strtoupper($filters['currency'] ?? self::DEFAULT_CURRENCY);
        $sort = $filters['sort_by'] ?? 'enrollments';

        return [
            'top_courses' => $this->getTopCourses($range, $currency, $sort, (int) ($filters['limit'] ?? 5)),
            'meta' => $this->meta($range, $currency, $sort),
        ];
    }

    public function resolveDateRange(string $period, ?string $startDate = null, ?string $endDate = null, ?string $groupBy = null): array
    {
        $tz = config('app.timezone');
        $now = CarbonImmutable::now($tz);
        $end = $now->endOfDay();

        $start = match ($period) {
            'last_7_days' => $now->subDays(6)->startOfDay(),
            'last_30_days' => $now->subDays(29)->startOfDay(),
            'last_3_months' => $now->subMonthsNoOverflow(3)->addDay()->startOfDay(),
            'last_6_months' => $now->subMonthsNoOverflow(6)->addDay()->startOfDay(),
            'this_year' => $now->startOfYear(),
            'custom' => CarbonImmutable::parse($startDate, $tz)->startOfDay(),
            'all_time' => $this->earliestActivity($tz) ?? $now->startOfDay(),
        };

        if ($period === 'custom') {
            $end = CarbonImmutable::parse($endDate, $tz)->endOfDay();
        }

        $days = (int) $start->diffInDays($end->startOfDay()) + 1;
        $comparable = $period !== 'all_time';

        return [
            'period' => $period,
            'start' => $start,
            'end' => $end,
            'days' => $days,
            'previous_start' => $comparable ? $start->subDays($days) : null,
            'previous_end' => $comparable ? $start->subSecond() : null,
            'group_by' => $groupBy ?: $this->autoGroup($days),
        ];
    }

    public static function calculateGrowthPercentage(float|int|null $current, float|int|null $previous): array
    {
        if ($previous === null || $current === null) {
            return ['value' => null, 'label' => 'n/a', 'direction' => 'neutral'];
        }

        if ((float) $previous === 0.0) {
            return (float) $current === 0.0
                ? ['value' => 0.0, 'label' => null, 'direction' => 'neutral']
                : ['value' => null, 'label' => 'new', 'direction' => 'up'];
        }

        $value = round((($current - $previous) / $previous) * 100, 1);

        return [
            'value' => $value,
            'label' => null,
            'direction' => $value > 0 ? 'up' : ($value < 0 ? 'down' : 'neutral'),
        ];
    }

    public function getDashboardStatistics(array $range, string $currency, array $sparklines = []): array
    {
        $users = User::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as students")
            ->selectRaw("SUM(CASE WHEN role = 'student' AND is_active = 1 THEN 1 ELSE 0 END) as active_students")
            ->selectRaw("SUM(CASE WHEN role = 'teacher' THEN 1 ELSE 0 END) as instructors")
            ->selectRaw("SUM(CASE WHEN role = 'teacher' AND approval_status = 'approved' THEN 1 ELSE 0 END) as approved_instructors")
            ->selectRaw("SUM(CASE WHEN role = 'teacher' AND approval_status = 'pending' THEN 1 ELSE 0 END) as pending_instructors")
            ->first();

        $newUsers = $this->periodCounts(User::query(), 'created_at', $range, [
            'total' => '1 = 1',
            'students' => "role = 'student'",
            'instructors' => "role = 'teacher'",
        ]);

        $courses = Course::query()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as published')
            ->first();
        $newCourses = $this->periodCounts(Course::query(), 'created_at', $range, ['total' => '1 = 1']);

        $enrollmentTotal = Enrollment::query()->count();
        $newEnrollments = $this->periodCounts(Enrollment::query(), self::ENROLLED_AT, $range, ['total' => '1 = 1'], true);

        $succeeded = fn () => Payment::query()->where('status', 'succeeded')->where('currency', $currency)->whereNotNull('paid_at');
        $lifetimeRevenue = (float) $succeeded()->sum('amount');
        $periodRevenue = $this->sumBetween($succeeded(), $range['start'], $range['end']);
        $previousRevenue = $range['previous_start'] ? $this->sumBetween($succeeded(), $range['previous_start'], $range['previous_end']) : null;
        $periodPayments = $succeeded()->whereBetween('paid_at', [$range['start'], $range['end']])->count();

        $completion = $this->completionFor($range['start'], $range['end']);
        $previousCompletion = $range['previous_start'] ? $this->completionFor($range['previous_start'], $range['previous_end']) : null;

        $oldestPending = User::query()->where('role', 'teacher')->where('approval_status', 'pending')->min('created_at');

        return [
            'total_users' => $this->stat((int) $users->total, $newUsers['total'], $sparklines['users'] ?? []),
            'total_revenue' => [
                'value' => round($lifetimeRevenue, 2),
                'period_value' => round($periodRevenue, 2),
                'previous_value' => $previousRevenue === null ? null : round($previousRevenue, 2),
                'payments_count' => $periodPayments,
                'currency' => $currency,
                'growth' => self::calculateGrowthPercentage($periodRevenue, $previousRevenue),
                'sparkline' => $sparklines['revenue'] ?? [],
            ],
            'total_courses' => $this->stat((int) $courses->total, $newCourses['total'], $sparklines['courses'] ?? [], [
                'published' => (int) $courses->published,
                'draft' => (int) $courses->total - (int) $courses->published,
            ]),
            'total_enrollments' => $this->stat($enrollmentTotal, $newEnrollments['total'], $sparklines['enrollments'] ?? []),
            'total_students' => $this->stat((int) $users->students, $newUsers['students'], $sparklines['students'] ?? [], [
                'active' => (int) $users->active_students,
            ]),
            'total_instructors' => $this->stat((int) $users->instructors, $newUsers['instructors'], $sparklines['instructors'] ?? [], [
                'approved' => (int) $users->approved_instructors,
            ]),
            'completion_rate' => [
                'value' => $completion['rate'],
                'completed' => $completion['completed'],
                'eligible' => $completion['eligible'],
                'previous_value' => $previousCompletion['rate'] ?? null,
                'change_points' => ($completion['rate'] !== null && ($previousCompletion['rate'] ?? null) !== null)
                    ? round($completion['rate'] - $previousCompletion['rate'], 1)
                    : null,
            ],
            'pending_applications' => [
                'value' => (int) $users->pending_instructors,
                'oldest_at' => $oldestPending ? CarbonImmutable::parse($oldestPending)->toIso8601String() : null,
            ],
        ];
    }

    public function getRevenueOverview(array $range, string $currency): array
    {
        $rows = Payment::query()
            ->where('status', 'succeeded')
            ->where('currency', $currency)
            ->whereBetween('paid_at', [$range['start'], $range['end']])
            ->selectRaw('DATE(paid_at) as day, SUM(amount) as revenue, COUNT(*) as payments')
            ->groupByRaw('DATE(paid_at)')
            ->get()
            ->keyBy('day');

        return array_map(function ($point) {
            $point['revenue'] = round($point['revenue'], 2);

            return $point;
        }, $this->bucketise($range, $rows, ['revenue', 'payments']));
    }

    public function getUserGrowth(array $range): array
    {
        $rows = User::query()
            ->whereBetween('created_at', [$range['start'], $range['end']])
            ->selectRaw('DATE(created_at) as day')
            ->selectRaw("SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as students")
            ->selectRaw("SUM(CASE WHEN role = 'teacher' THEN 1 ELSE 0 END) as instructors")
            ->selectRaw("SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins")
            ->groupByRaw('DATE(created_at)')
            ->get()
            ->keyBy('day');

        return $this->bucketise($range, $rows, ['students', 'instructors', 'admins']);
    }

    public function getEnrollmentTrends(array $range): array
    {
        $rows = Enrollment::query()
            ->whereRaw(self::ENROLLED_AT.' BETWEEN ? AND ?', [$range['start'], $range['end']])
            ->selectRaw('DATE('.self::ENROLLED_AT.') as day, COUNT(*) as enrollments')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed")
            ->groupByRaw('DATE('.self::ENROLLED_AT.')')
            ->get()
            ->keyBy('day');

        return $this->bucketise($range, $rows, ['enrollments', 'active', 'completed']);
    }

    public function getCoursesByLevel(): array
    {
        $rows = Course::query()
            ->selectRaw('level, COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as published')
            ->groupBy('level')
            ->get()
            ->keyBy('level');

        $sum = (int) $rows->sum('total');

        return array_map(function ($level) use ($rows, $sum) {
            $count = (int) ($rows[$level]->total ?? 0);

            return [
                'level' => $level,
                'count' => $count,
                'published' => (int) ($rows[$level]->published ?? 0),
                'percentage' => $sum ? round($count / $sum * 100, 1) : 0.0,
            ];
        }, self::COURSE_LEVELS);
    }

    public function getTopCourses(array $range, string $currency, string $sortBy = 'enrollments', int $limit = 5): Collection
    {
        $enrollments = Enrollment::query()
            ->whereRaw(self::ENROLLED_AT.' BETWEEN ? AND ?', [$range['start'], $range['end']])
            ->selectRaw('course_id, COUNT(*) as students_count')
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count")
            ->groupBy('course_id');

        $revenue = Payment::query()
            ->where('status', 'succeeded')
            ->where('currency', $currency)
            ->whereBetween('paid_at', [$range['start'], $range['end']])
            ->selectRaw('course_id, SUM(amount) as revenue')
            ->groupBy('course_id');

        $ratings = CourseReview::query()
            ->selectRaw('course_id, AVG(rating) as average_rating, COUNT(*) as reviews_count')
            ->groupBy('course_id');

        $completionExpr = 'CASE WHEN COALESCE(e.students_count, 0) = 0 THEN NULL ELSE (e.completed_count * 100.0 / e.students_count) END';

        $query = Course::query()
            ->with('teacher:id,name,avatar')
            ->leftJoinSub($enrollments, 'e', 'e.course_id', '=', 'courses.id')
            ->leftJoinSub($revenue, 'r', 'r.course_id', '=', 'courses.id')
            ->leftJoinSub($ratings, 'rv', 'rv.course_id', '=', 'courses.id')
            ->select('courses.id', 'courses.teacher_id', 'courses.title', 'courses.thumbnail', 'courses.is_published')
            ->selectRaw('COALESCE(e.students_count, 0) as students_count')
            ->selectRaw('COALESCE(e.completed_count, 0) as completed_count')
            ->selectRaw('COALESCE(r.revenue, 0) as revenue')
            ->selectRaw('rv.average_rating as average_rating')
            ->selectRaw('COALESCE(rv.reviews_count, 0) as reviews_count')
            ->selectRaw("$completionExpr as completion_rate");

        match ($sortBy) {
            'revenue' => $query->orderByRaw('COALESCE(r.revenue, 0) DESC'),
            'rating' => $query->orderByRaw('CASE WHEN rv.average_rating IS NULL THEN 1 ELSE 0 END')
                ->orderByRaw('rv.average_rating DESC')
                ->orderByRaw('COALESCE(rv.reviews_count, 0) DESC'),
            'completion' => $query->orderByRaw("CASE WHEN ($completionExpr) IS NULL THEN 1 ELSE 0 END")
                ->orderByRaw("$completionExpr DESC"),
            default => $query,
        };

        return $query
            ->orderByRaw('COALESCE(e.students_count, 0) DESC')
            ->orderByRaw('COALESCE(r.revenue, 0) DESC')
            ->orderBy('courses.id')
            ->limit($limit)
            ->get()
            ->each(fn ($course, $i) => $course->setAttribute('rank', $i + 1)
                ->setAttribute('currency', $currency));
    }

    public function getPendingInstructors(int $limit = 5): array
    {
        $query = User::query()->where('role', 'teacher')->where('approval_status', 'pending');

        return [
            'total' => (clone $query)->count(),
            'items' => $query
                ->select('id', 'name', 'email', 'avatar', 'specialization', 'approval_status', 'created_at')
                ->latest('created_at')
                ->orderByDesc('id')
                ->limit($limit)
                ->get(),
        ];
    }

    public function getRecentTransactions(array $range, int $limit = 5): Collection
    {
        return Payment::query()
            ->with(['student:id,name,avatar', 'course:id,title'])
            ->whereBetween('created_at', [$range['start'], $range['end']])
            ->select('id', 'student_id', 'course_id', 'amount', 'currency', 'status', 'paid_at', 'created_at')
            ->latest('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    private function stat(int $total, array $period, array $sparkline, array $extra = []): array
    {
        return array_merge([
            'value' => $total,
            'period_value' => $period['current'],
            'previous_value' => $period['previous'],
            'growth' => self::calculateGrowthPercentage($period['current'], $period['previous']),
            'sparkline' => $sparkline,
        ], $extra);
    }

    private function periodCounts(Builder $query, string $column, array $range, array $conditions, bool $raw = false): array
    {
        $col = $raw ? $column : DB::getQueryGrammar()->wrap($column);
        $lower = $range['previous_start'] ?? $range['start'];

        foreach ($conditions as $key => $condition) {
            $query->selectRaw("SUM(CASE WHEN ($condition) AND $col BETWEEN ? AND ? THEN 1 ELSE 0 END) as {$key}_current", [$range['start'], $range['end']]);
            if ($range['previous_start']) {
                $query->selectRaw("SUM(CASE WHEN ($condition) AND $col BETWEEN ? AND ? THEN 1 ELSE 0 END) as {$key}_previous", [$range['previous_start'], $range['previous_end']]);
            }
        }

        $row = $query->whereRaw("$col BETWEEN ? AND ?", [$lower, $range['end']])->toBase()->first();

        $out = [];
        foreach (array_keys($conditions) as $key) {
            $out[$key] = [
                'current' => (int) ($row->{"{$key}_current"} ?? 0),
                'previous' => $range['previous_start'] ? (int) ($row->{"{$key}_previous"} ?? 0) : null,
            ];
        }

        return $out;
    }

    private function completionFor(CarbonImmutable $start, CarbonImmutable $end): array
    {
        $row = Enrollment::query()
            ->whereRaw(self::ENROLLED_AT.' BETWEEN ? AND ?', [$start, $end])
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw('COUNT(*) as eligible')
            ->toBase()
            ->first();

        $completed = (int) ($row->completed ?? 0);
        $eligible = (int) ($row->eligible ?? 0);

        return [
            'completed' => $completed,
            'eligible' => $eligible,
            'rate' => $eligible ? round($completed / $eligible * 100, 1) : null,
        ];
    }

    private function sumBetween(Builder $query, CarbonImmutable $start, CarbonImmutable $end): float
    {
        return (float) $query->whereBetween('paid_at', [$start, $end])->sum('amount');
    }

    private function dailyCounts(Builder $query, string $column, array $range): Collection
    {
        return $query
            ->whereBetween($column, [$range['start'], $range['end']])
            ->selectRaw("DATE($column) as day, COUNT(*) as courses")
            ->groupByRaw("DATE($column)")
            ->get()
            ->keyBy('day');
    }

    public function bucketise(array $range, Collection $rows, array $fields): array
    {
        $buckets = [];
        $group = $range['group_by'];

        foreach (CarbonPeriod::create($range['start']->startOfDay(), '1 day', $range['end']->startOfDay()) as $day) {
            $day = CarbonImmutable::instance($day);
            $bucketStart = match ($group) {
                'week' => $day->startOfWeek(),
                'month' => $day->startOfMonth(),
                default => $day,
            };
            $key = $bucketStart->toDateString();

            if (! isset($buckets[$key])) {
                $buckets[$key] = [
                    'key' => $key,
                    'label' => $this->bucketLabel($bucketStart, $group),
                    'start' => max($bucketStart, $range['start']->startOfDay())->toDateString(),
                    'end' => $day->toDateString(),
                ] + array_fill_keys($fields, 0);
            }

            $buckets[$key]['end'] = $day->toDateString();
            $row = $rows->get($day->toDateString());
            foreach ($fields as $field) {
                $buckets[$key][$field] += $row ? (float) $row->{$field} : 0;
            }
        }

        return array_values(array_map(function ($bucket) use ($fields) {
            foreach ($fields as $field) {
                if ($field !== 'revenue') {
                    $bucket[$field] = (int) $bucket[$field];
                }
            }

            return $bucket;
        }, $buckets));
    }

    private function bucketLabel(CarbonImmutable $date, string $group): string
    {
        return match ($group) {
            'month' => $date->format('M Y'),
            'week' => 'Week of '.$date->format('M j'),
            default => $date->format('M j'),
        };
    }

    private function autoGroup(int $days): string
    {
        return match (true) {
            $days <= 31 => 'day',
            $days <= 120 => 'week',
            default => 'month',
        };
    }

    private function earliestActivity(string $tz): ?CarbonImmutable
    {
        $dates = array_filter([
            User::query()->min('created_at'),
            Course::query()->min('created_at'),
            Payment::query()->min('created_at'),
            Enrollment::query()->min(DB::raw(self::ENROLLED_AT)),
        ]);

        return $dates ? CarbonImmutable::parse(min($dates), $tz)->startOfDay() : null;
    }

    private function meta(array $range, string $currency, string $sort): array
    {
        return [
            'period' => $range['period'],
            'start_date' => $range['start']->toDateString(),
            'end_date' => $range['end']->toDateString(),
            'previous_start_date' => $range['previous_start']?->toDateString(),
            'previous_end_date' => $range['previous_end']?->toDateString(),
            'group_by' => $range['group_by'],
            'sort_by' => $sort,
            'currency' => $currency,
            'timezone' => config('app.timezone'),
            'last_updated' => CarbonImmutable::now(config('app.timezone'))->toIso8601String(),
        ];
    }
}
