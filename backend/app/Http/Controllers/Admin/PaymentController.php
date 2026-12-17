<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ListPaymentsRequest;
use App\Http\Resources\Admin\PaymentDetailResource;
use App\Http\Resources\Admin\PaymentResource;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function index(ListPaymentsRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $monthStart = ! empty($validated['month'])
            ? Carbon::createFromFormat('Y-m', $validated['month'])->startOfMonth()
            : now()->startOfMonth();
        $monthEnd = $monthStart->copy()->endOfMonth();

        $statusCountsRow = DB::table('payments')
            ->selectRaw("SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) as succeeded")
            ->selectRaw("SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending")
            ->selectRaw("SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed")
            ->selectRaw("SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) as refunded")
            ->first();

        $totalRevenueByCurrency = DB::table('payments')
            ->where('status', 'succeeded')
            ->whereNotNull('paid_at')
            ->select('currency')
            ->selectRaw('SUM(amount) as total')
            ->groupBy('currency')
            ->orderByRaw("CASE WHEN currency = 'JOD' THEN 0 ELSE 1 END")
            ->orderBy('currency')
            ->get()
            ->map(fn ($row) => [
                'currency' => $row->currency,
                'total' => number_format((float) $row->total, 2, '.', ''),
            ])
            ->values();

        $monthlyRevenueByCurrency = DB::table('payments')
            ->where('status', 'succeeded')
            ->whereNotNull('paid_at')
            ->whereBetween('paid_at', [$monthStart, $monthEnd])
            ->select('currency')
            ->selectRaw('SUM(amount) as total')
            ->groupBy('currency')
            ->orderByRaw("CASE WHEN currency = 'JOD' THEN 0 ELSE 1 END")
            ->orderBy('currency')
            ->get()
            ->map(fn ($row) => [
                'currency' => $row->currency,
                'total' => number_format((float) $row->total, 2, '.', ''),
            ])
            ->values();

        $monthlySeries = DB::table('payments')
            ->where('status', 'succeeded')
            ->whereNotNull('paid_at')
            ->where('paid_at', '>=', now()->subMonths(11)->startOfMonth())
            ->selectRaw("DATE_FORMAT(paid_at, '%Y-%m') as month")
            ->selectRaw('currency')
            ->selectRaw('SUM(amount) as total')
            ->groupBy('month', 'currency')
            ->orderBy('month')
            ->orderByRaw("CASE WHEN currency = 'JOD' THEN 0 ELSE 1 END")
            ->get()
            ->map(fn ($row) => [
                'month' => $row->month,
                'currency' => $row->currency,
                'total' => number_format((float) $row->total, 2, '.', ''),
            ])
            ->values();

        $topCourses = DB::table('payments')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->where('payments.status', 'succeeded')
            ->select([
                'courses.id as course_id',
                'courses.title',
                'teachers.name as teacher_name',
                'payments.currency',
            ])
            ->selectRaw('COUNT(payments.id) as sales_count')
            ->selectRaw('SUM(payments.amount) as total_revenue')
            ->groupBy('courses.id', 'courses.title', 'teachers.name', 'payments.currency')
            ->orderByDesc('sales_count')
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'course_id' => (int) $row->course_id,
                'title' => $row->title,
                'teacher_name' => $row->teacher_name,
                'sales_count' => (int) $row->sales_count,
                'currency' => $row->currency,
                'total_revenue' => number_format((float) $row->total_revenue, 2, '.', ''),
            ])
            ->values();

        $query = DB::table('payments')
            ->join('users as students', 'students.id', '=', 'payments.student_id')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->select([
                'payments.id',
                'payments.transaction_id',
                'payments.student_id',
                'students.name as student_name',
                'students.email as student_email',
                'payments.course_id',
                'courses.title as course_title',
                'teachers.id as teacher_id',
                'teachers.name as teacher_name',
                'payments.amount',
                'payments.currency',
                'payments.payment_method',
                'payments.status',
                'payments.paid_at',
                'payments.created_at',
            ]);

        if (! empty($validated['search'])) {
            $search = $validated['search'];
            $query->where('payments.transaction_id', 'like', "%{$search}%");
        }

        if (! empty($validated['status'])) {
            $query->where('payments.status', $validated['status']);
        }

        if (! empty($validated['payment_method'])) {
            $query->where('payments.payment_method', $validated['payment_method']);
        }

        if (! empty($validated['currency'])) {
            $query->where('payments.currency', strtoupper($validated['currency']));
        }

        if (! empty($validated['date_from'])) {
            $query->whereDate(DB::raw('COALESCE(payments.paid_at, payments.created_at)'), '>=', $validated['date_from']);
        }

        if (! empty($validated['date_to'])) {
            $query->whereDate(DB::raw('COALESCE(payments.paid_at, payments.created_at)'), '<=', $validated['date_to']);
        }

        $sortBy = $validated['sort_by'] ?? 'created_at';
        $sortDir = $validated['sort_dir'] ?? 'desc';

        $sortMap = [
            'created_at' => 'payments.created_at',
            'paid_at' => 'payments.paid_at',
            'amount' => 'payments.amount',
            'status' => 'payments.status',
        ];

        $query->orderBy($sortMap[$sortBy], $sortDir);

        $perPage = (int) ($validated['per_page'] ?? 15);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'summary' => [
                'default_currency' => 'JOD',
                'selected_month' => $monthStart->format('Y-m'),
                'total_revenue' => $totalRevenueByCurrency,
                'monthly_revenue' => $monthlyRevenueByCurrency,
                'status_counts' => [
                    'succeeded' => (int) ($statusCountsRow->succeeded ?? 0),
                    'pending' => (int) ($statusCountsRow->pending ?? 0),
                    'failed' => (int) ($statusCountsRow->failed ?? 0),
                    'refunded' => (int) ($statusCountsRow->refunded ?? 0),
                ],
                'monthly_series' => $monthlySeries,
                'top_courses' => $topCourses,
            ],
            'data' => PaymentResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $payment = DB::table('payments')
            ->join('users as students', 'students.id', '=', 'payments.student_id')
            ->join('courses', 'courses.id', '=', 'payments.course_id')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->leftJoin('enrollments', 'enrollments.payment_id', '=', 'payments.id')
            ->where('payments.id', $id)
            ->select([
                'payments.id',
                'payments.transaction_id',
                'payments.amount',
                'payments.currency',
                'payments.payment_method',
                'payments.status',
                'payments.paid_at',
                'payments.created_at',
                'students.id as student_id',
                'students.name as student_name',
                'students.email as student_email',
                'students.avatar as student_avatar',
                'courses.id as course_id',
                'courses.title as course_title',
                'courses.level as course_level',
                'courses.price as course_price',
                'teachers.id as teacher_id',
                'teachers.name as teacher_name',
                'teachers.email as teacher_email',
                'enrollments.id as enrollment_id',
                'enrollments.status as enrollment_status',
                'enrollments.enrolled_at',
                'enrollments.completed_at',
            ])
            ->first();

        if (! $payment) {
            return response()->json(['message' => 'Payment not found.'], 404);
        }

        return response()->json([
            'data' => new PaymentDetailResource($payment),
        ]);
    }
}