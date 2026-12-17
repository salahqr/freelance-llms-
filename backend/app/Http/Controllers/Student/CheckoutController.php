<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CheckoutController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $studentId = $request->user()->id;

        $validated = $request->validate([
            'course_id' => ['required', 'integer'],
            'payment_method' => ['required', 'string', 'max:100'],
            'currency' => ['nullable', 'string', 'size:3'],
        ]);

        $course = DB::table('courses')
            ->where('id', (int) $validated['course_id'])
            ->where('is_published', true)
            ->first(['id', 'title', 'price']);

        if (! $course) {
            abort(404, 'Course not found.');
        }

        if ((float) $course->price <= 0) {
            return response()->json([
                'message' => 'This course is free and does not require payment.',
            ], 422);
        }

        $existingEnrollment = DB::table('enrollments')
            ->where('student_id', $studentId)
            ->where('course_id', $course->id)
            ->first();

        if ($existingEnrollment && $existingEnrollment->status !== 'cancelled') {
            return response()->json([
                'message' => 'You are already enrolled in this course.',
            ], 409);
        }

        $currency = strtoupper($validated['currency'] ?? 'JOD');
        $now = now();

        $result = DB::transaction(function () use (
            $studentId,
            $course,
            $validated,
            $currency,
            $existingEnrollment,
            $now
        ) {
            $transactionId = 'TXN-' . strtoupper(Str::random(12));

            $paymentId = DB::table('payments')->insertGetId([
                'student_id' => $studentId,
                'course_id' => $course->id,
                'amount' => $course->price,
                'currency' => $currency,
                'payment_method' => trim($validated['payment_method']),
                'transaction_id' => $transactionId,
                'status' => 'succeeded',
                'paid_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            if ($existingEnrollment) {
                DB::table('enrollments')
                    ->where('id', $existingEnrollment->id)
                    ->update([
                        'payment_id' => $paymentId,
                        'status' => 'active',
                        'enrolled_at' => $now,
                        'completed_at' => null,
                        'updated_at' => $now,
                    ]);
                $enrollmentId = $existingEnrollment->id;
            } else {
                $enrollmentId = DB::table('enrollments')->insertGetId([
                    'student_id' => $studentId,
                    'course_id' => $course->id,
                    'payment_id' => $paymentId,
                    'status' => 'active',
                    'enrolled_at' => $now,
                    'completed_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            return [
                'payment' => [
                    'id' => (int) $paymentId,
                    'course_id' => (int) $course->id,
                    'course_title' => $course->title,
                    'amount' => (float) $course->price,
                    'currency' => $currency,
                    'payment_method' => trim($validated['payment_method']),
                    'transaction_id' => $transactionId,
                    'status' => 'succeeded',
                    'paid_at' => $now->toISOString(),
                ],
                'enrollment' => [
                    'id' => (int) $enrollmentId,
                    'student_id' => (int) $studentId,
                    'course_id' => (int) $course->id,
                    'payment_id' => (int) $paymentId,
                    'status' => 'active',
                    'enrolled_at' => $now->toISOString(),
                ],
            ];
        });

        return response()->json([
            'message' => 'Payment completed and enrollment activated.',
            'data' => $result,
        ], 201);
    }
}