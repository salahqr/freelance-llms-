<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPaymentsTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(array $overrides = []): User
    {
        return User::forceCreate(array_merge([
            'name' => 'Test User',
            'email' => uniqid('user_', true) . '@example.com',
            'password' => Hash::make('password'),
            'role' => 'student',
            'is_active' => true,
        ], $overrides));
    }

    public function test_guest_and_non_admin_cannot_access_payments(): void
    {
        $this->getJson('/api/admin/payments')->assertStatus(401);

        $student = $this->makeUser(['role' => 'student']);
        Sanctum::actingAs($student);
        $this->getJson('/api/admin/payments')->assertStatus(403);
    }

    public function test_revenue_counts_only_succeeded_payments_and_separates_currencies(): void
    {
        $admin = $this->makeUser(['role' => 'admin']);
        $teacher = $this->makeUser(['role' => 'teacher']);
        $student = $this->makeUser(['role' => 'student']);

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'React Mastery',
            'level' => 'intermediate',
            'price' => 15.00,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('payments')->insert([
            [
                'student_id' => $student->id,
                'course_id' => $courseId,
                'amount' => 10.00,
                'currency' => 'JOD',
                'payment_method' => 'card',
                'transaction_id' => 'txn_1',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $courseId,
                'amount' => 15.00,
                'currency' => 'JOD',
                'payment_method' => 'card',
                'transaction_id' => 'txn_2',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $courseId,
                'amount' => 5.00,
                'currency' => 'JOD',
                'payment_method' => 'card',
                'transaction_id' => 'txn_3',
                'status' => 'refunded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $courseId,
                'amount' => 30.00,
                'currency' => 'JOD',
                'payment_method' => 'card',
                'transaction_id' => 'txn_4',
                'status' => 'pending',
                'paid_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $courseId,
                'amount' => 40.00,
                'currency' => 'USD',
                'payment_method' => 'card',
                'transaction_id' => 'txn_5',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/admin/payments')->assertOk();

        $response->assertJsonPath('summary.default_currency', 'JOD');
        $response->assertJsonPath('summary.total_revenue.0.currency', 'JOD');
        $response->assertJsonPath('summary.total_revenue.0.total', '25.00');
        $response->assertJsonPath('summary.total_revenue.1.currency', 'USD');
        $response->assertJsonPath('summary.total_revenue.1.total', '40.00');
        $response->assertJsonPath('summary.status_counts.succeeded', 3);
        $response->assertJsonPath('summary.status_counts.refunded', 1);
        $response->assertJsonPath('summary.status_counts.pending', 1);
    }

    public function test_payment_detail_without_enrollment_returns_null_and_missing_returns_404(): void
    {
        $admin = $this->makeUser(['role' => 'admin']);
        $teacher = $this->makeUser(['role' => 'teacher']);
        $student = $this->makeUser(['role' => 'student']);

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'Docker Fundamentals',
            'level' => 'beginner',
            'price' => 12.50,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $paymentId = DB::table('payments')->insertGetId([
            'student_id' => $student->id,
            'course_id' => $courseId,
            'amount' => 12.50,
            'currency' => 'JOD',
            'payment_method' => 'card',
            'transaction_id' => 'pi_no_enrollment',
            'status' => 'succeeded',
            'paid_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/payments/{$paymentId}")
            ->assertOk()
            ->assertJsonPath('data.transaction_id', 'pi_no_enrollment')
            ->assertJsonPath('data.enrollment', null);

        $this->getJson('/api/admin/payments/999999')->assertStatus(404);
    }
}