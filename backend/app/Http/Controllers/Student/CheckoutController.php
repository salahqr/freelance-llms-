<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Services\StripeCheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Stripe\Exception\ApiErrorException;

class CheckoutController extends Controller
{
    public function __construct(private readonly StripeCheckoutService $stripe) {}

    public function showCourse(Request $request, int $courseId): JsonResponse
    {
        $studentId = $request->user()->id;

        $course = DB::table('courses')
            ->join('users as teachers', 'teachers.id', '=', 'courses.teacher_id')
            ->where('courses.id', $courseId)
            ->where('courses.is_published', true)
            ->select([
                'courses.id',
                'courses.title',
                'courses.description',
                'courses.level',
                'courses.price',
                'courses.thumbnail',
                'teachers.name as teacher_name',
                'teachers.avatar as teacher_avatar',
            ])
            ->first();

        if (! $course) {
            abort(404, 'Course not found.');
        }

        $lessonsCount = DB::table('lessons')
            ->where('course_id', $course->id)
            ->where('is_published', true)
            ->count();

        $alreadyEnrolled = DB::table('enrollments')
            ->where('student_id', $studentId)
            ->where('course_id', $course->id)
            ->where('status', '!=', 'cancelled')
            ->exists();

        $defaultCurrency = strtoupper((string) (config('services.stripe.currency') ?: env('STRIPE_CURRENCY', 'USD')));

        return response()->json([
            'data' => [
                'id' => (int) $course->id,
                'title' => $course->title,
                'description' => $course->description,
                'level' => $course->level,
                'price' => (float) $course->price,
                'thumbnail' => $course->thumbnail,
                'teacher_name' => $course->teacher_name,
                'teacher_avatar' => $course->teacher_avatar,
                'lessons_count' => $lessonsCount,
                'already_enrolled' => $alreadyEnrolled,
                'currency' => $defaultCurrency,
            ],
        ]);
    }

    public function createSession(Request $request): JsonResponse
    {
        $student = $request->user();

        $validated = $request->validate([
            'course_id' => ['required', 'integer'],
            'currency' => ['nullable', 'string', 'size:3'],
        ]);

        $course = DB::table('courses')
            ->where('id', (int) $validated['course_id'])
            ->where('is_published', true)
            ->first(['id', 'title', 'description', 'price']);

        if (! $course) {
            abort(404, 'Course not found.');
        }

        if ((float) $course->price <= 0) {
            return response()->json([
                'message' => 'This course is free and does not require Stripe checkout.',
            ], 422);
        }

        $alreadyEnrolled = DB::table('enrollments')
            ->where('student_id', $student->id)
            ->where('course_id', $course->id)
            ->where('status', '!=', 'cancelled')
            ->exists();

        if ($alreadyEnrolled) {
            return response()->json([
                'message' => 'You are already enrolled in this course.',
            ], 409);
        }

        $currency = strtoupper((string) ($validated['currency'] ?? config('services.stripe.currency') ?: env('STRIPE_CURRENCY', 'USD')));
        $frontendUrl = rtrim((string) config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')), '/');

        try {
            $session = $this->stripe->createCheckoutSession([
                'student_id' => $student->id,
                'customer_email' => $student->email,
                'course_id' => $course->id,
                'course_title' => $course->title,
                'course_description' => $course->description ? mb_substr(strip_tags($course->description), 0, 200) : null,
                'amount' => (float) $course->price,
                'currency' => $currency,
                'success_url' => $frontendUrl . '/payment/result?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $frontendUrl . '/payment/result?status=cancelled&course_id=' . $course->id,
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 500);
        } catch (ApiErrorException $e) {
            return response()->json([
                'message' => 'Unable to initialize Stripe checkout session: ' . $e->getMessage(),
            ], 502);
        }

        $now = now();
        $paymentId = DB::table('payments')->insertGetId([
            'student_id' => $student->id,
            'course_id' => $course->id,
            'amount' => $course->price,
            'currency' => $currency,
            'payment_method' => 'stripe',
            'transaction_id' => $session['id'],
            'status' => 'pending',
            'paid_at' => null,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return response()->json([
            'data' => [
                'payment_id' => (int) $paymentId,
                'session_id' => $session['id'],
                'checkout_url' => $session['url'],
            ],
        ], 201);
    }

    public function verifySession(Request $request): JsonResponse
    {
        $studentId = $request->user()->id;

        $validated = $request->validate([
            'session_id' => ['required', 'string', 'max:255'],
        ]);

        $sessionId = trim($validated['session_id']);

        try {
            $session = $this->stripe->retrieveCheckoutSession($sessionId);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 500);
        } catch (ApiErrorException $e) {
            return response()->json([
                'message' => 'Could not verify payment session with Stripe.',
            ], 422);
        }

        $metaStudentId = isset($session['metadata']['student_id']) ? (int) $session['metadata']['student_id'] : null;
        $metaCourseId = isset($session['metadata']['course_id']) ? (int) $session['metadata']['course_id'] : null;

        $existingPayment = DB::table('payments')
            ->where('transaction_id', $sessionId)
            ->first();

        $ownerId = $existingPayment ? (int) $existingPayment->student_id : $metaStudentId;
        if ($ownerId !== $studentId) {
            abort(403, 'You are not authorized to verify this payment session.');
        }

        $courseId = $existingPayment ? (int) $existingPayment->course_id : $metaCourseId;
        $course = $courseId
            ? DB::table('courses')->where('id', $courseId)->first(['id', 'title', 'price'])
            : null;

        if (! $course) {
            abort(404, 'Associated course not found.');
        }

        $isPaid = ($session['payment_status'] ?? null) === 'paid';
        $isExpired = ($session['status'] ?? null) === 'expired';

        $payload = DB::transaction(function () use (
            $studentId,
            $course,
            $session,
            $sessionId,
            $isPaid,
            $isExpired
        ) {
            $now = now();
            $payment = DB::table('payments')
                ->where('transaction_id', $sessionId)
                ->lockForUpdate()
                ->first();

            if ($isPaid) {
                $paidAt = $payment?->paid_at ?? $now;
                $currency = $payment?->currency ?? ($session['currency'] ?: 'USD');

                if ($payment) {
                    if ($payment->status !== 'succeeded') {
                        DB::table('payments')
                            ->where('id', $payment->id)
                            ->update([
                                'status' => 'succeeded',
                                'payment_method' => 'stripe',
                                'paid_at' => $paidAt,
                                'updated_at' => $now,
                            ]);
                    }
                    $paymentId = (int) $payment->id;
                    $amount = (float) $payment->amount;
                } else {
                    $amount = (float) $course->price;
                    $paymentId = (int) DB::table('payments')->insertGetId([
                        'student_id' => $studentId,
                        'course_id' => $course->id,
                        'amount' => $amount,
                        'currency' => $currency,
                        'payment_method' => 'stripe',
                        'transaction_id' => $sessionId,
                        'status' => 'succeeded',
                        'paid_at' => $paidAt,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                $enrollment = DB::table('enrollments')
                    ->where('student_id', $studentId)
                    ->where('course_id', $course->id)
                    ->lockForUpdate()
                    ->first();

                if ($enrollment) {
                    if ($enrollment->status === 'cancelled' || ! $enrollment->payment_id) {
                        DB::table('enrollments')
                            ->where('id', $enrollment->id)
                            ->update([
                                'payment_id' => $paymentId,
                                'status' => $enrollment->status === 'completed' ? 'completed' : 'active',
                                'enrolled_at' => $enrollment->enrolled_at ?? $now,
                                'updated_at' => $now,
                            ]);
                    }
                    $enrollmentId = (int) $enrollment->id;
                    $enrollmentStatus = $enrollment->status === 'completed' ? 'completed' : 'active';
                    $enrolledAt = $enrollment->enrolled_at ?? $now->toISOString();
                } else {
                    $enrollmentId = (int) DB::table('enrollments')->insertGetId([
                        'student_id' => $studentId,
                        'course_id' => $course->id,
                        'payment_id' => $paymentId,
                        'status' => 'active',
                        'enrolled_at' => $now,
                        'completed_at' => null,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                    $enrollmentStatus = 'active';
                    $enrolledAt = $now->toISOString();
                }

                return [
                    'verified' => true,
                    'status' => 'succeeded',
                    'payment' => [
                        'id' => $paymentId,
                        'course_id' => (int) $course->id,
                        'course_title' => $course->title,
                        'amount' => $amount,
                        'currency' => $currency,
                        'payment_method' => 'stripe',
                        'transaction_id' => $sessionId,
                        'status' => 'succeeded',
                        'paid_at' => (string) $paidAt,
                    ],
                    'enrollment' => [
                        'id' => $enrollmentId,
                        'student_id' => (int) $studentId,
                        'course_id' => (int) $course->id,
                        'payment_id' => $paymentId,
                        'status' => $enrollmentStatus,
                        'enrolled_at' => (string) $enrolledAt,
                    ],
                ];
            }

            $status = $isExpired ? 'failed' : ($payment->status ?? 'pending');
            if ($payment && $payment->status === 'pending' && $isExpired) {
                DB::table('payments')
                    ->where('id', $payment->id)
                    ->update([
                        'status' => 'failed',
                        'updated_at' => $now,
                    ]);
            }

            return [
                'verified' => false,
                'status' => $status,
                'payment' => $payment ? [
                    'id' => (int) $payment->id,
                    'course_id' => (int) $course->id,
                    'course_title' => $course->title,
                    'amount' => (float) $payment->amount,
                    'currency' => $payment->currency,
                    'payment_method' => $payment->payment_method,
                    'transaction_id' => $sessionId,
                    'status' => $status,
                    'paid_at' => $payment->paid_at,
                ] : null,
                'enrollment' => null,
            ];
        });

        return response()->json(['data' => $payload]);
    }
}