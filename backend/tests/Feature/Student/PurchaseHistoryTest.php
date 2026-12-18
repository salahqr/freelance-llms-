<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PurchaseHistoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_history_and_totals_only_include_the_signed_in_students_payments(): void
    {
        $student = User::factory()->create();
        $other = User::factory()->create();
        $course = Course::create([
            'teacher_id' => User::factory()->teacher()->create()->id,
            'title' => 'Freelancing',
            'level' => 'beginner',
        ]);

        foreach ([
            [$student->id, 'JOD', 29, 'succeeded'],
            [$student->id, 'USD', 15, 'succeeded'],
            [$student->id, 'JOD', 49, 'failed'],
            [$other->id, 'JOD', 99, 'succeeded'],
        ] as [$studentId, $currency, $amount, $status]) {
            Payment::create([
                'student_id' => $studentId,
                'course_id' => $course->id,
                'currency' => $currency,
                'amount' => $amount,
                'status' => $status,
            ]);
        }

        Sanctum::actingAs($student);
        $this->getJson('/api/student/purchases')->assertOk()
            ->assertJsonCount(3, 'data.purchases')
            ->assertJsonPath('data.purchases.0.course', 'Freelancing')
            ->assertJsonPath('data.summary.successful_payments', 2)
            ->assertJsonPath('data.summary.failed_payments', 1)
            ->assertJsonPath('data.summary.total_spent', [
                ['currency' => 'JOD', 'amount' => '29.00'],
                ['currency' => 'USD', 'amount' => '15.00'],
            ]);
    }

    public function test_history_requires_an_active_student(): void
    {
        $this->getJson('/api/student/purchases')->assertUnauthorized();
        Sanctum::actingAs(User::factory()->teacher()->create());
        $this->getJson('/api/student/purchases')->assertForbidden();
        Sanctum::actingAs(User::factory()->inactive()->create());
        $this->getJson('/api/student/purchases')->assertForbidden();
    }
}
