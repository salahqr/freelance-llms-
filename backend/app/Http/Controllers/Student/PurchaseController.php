<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate(['page' => ['sometimes', 'integer', 'min:1']]);
        $payments = Payment::query()->where('student_id', $request->user()->id);

        $counts = (clone $payments)->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')->pluck('total', 'status');
        $totals = (clone $payments)->where('status', 'succeeded')
            ->selectRaw('currency, SUM(amount) as total')
            ->groupBy('currency')->orderBy('currency')->get()
            ->map(fn ($row) => [
                'currency' => $row->currency,
                'amount' => number_format((float) $row->total, 2, '.', ''),
            ]);

        $page = $payments->with('course:id,title,thumbnail')
            ->orderByRaw('COALESCE(paid_at, created_at) DESC')
            ->orderByDesc('id')->paginate(15);

        return response()->json(['data' => [
            'purchases' => $page->getCollection()->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'course' => $payment->course?->title,
                'thumbnail' => $payment->course?->thumbnail,
                'amount' => $payment->amount,
                'currency' => $payment->currency,
                'date' => ($payment->paid_at ?? $payment->created_at)?->toIso8601String(),
                'method' => $payment->payment_method,
                'status' => $payment->status,
                'reference' => 'PAY-'.$payment->id,
            ]),
            'summary' => [
                'total_spent' => $totals,
                'successful_payments' => (int) ($counts['succeeded'] ?? 0),
                'failed_payments' => (int) ($counts['failed'] ?? 0),
            ],
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
                'total' => $page->total(),
            ],
        ]]);
    }
}
