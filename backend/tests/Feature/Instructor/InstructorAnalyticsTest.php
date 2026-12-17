<?php

namespace Tests\Feature\Instructor;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InstructorAnalyticsTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(string $role, array $overrides = []): User
    {
        return User::create(array_merge([
            'name' => ucfirst($role) . ' User',
            'email' => $role . '.' . uniqid() . '@example.com',
            'password' => Hash::make('password'),
            'role' => $role,
            'approval_status' => $role === 'teacher' ? 'approved' : null,
            'is_active' => true,
        ], $overrides));
    }

    public function test_analytics_counts_only_succeeded_payments_separates_currencies_and_scopes_to_instructor(): void
    {
        $teacher = $this->createUser('teacher');
        $otherTeacher = $this->createUser('teacher');
        $student = $this->createUser('student');

        $course = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'React Pro',
            'level' => 'advanced',
            'price' => 100,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $otherCourse = DB::table('courses')->insertGetId([
            'teacher_id' => $otherTeacher->id,
            'title' => 'Hidden Course',
            'level' => 'beginner',
            'price' => 200,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('payments')->insert([
            [
                'student_id' => $student->id,
                'course_id' => $course,
                'amount' => 100,
                'currency' => 'JOD',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $course,
                'amount' => 50,
                'currency' => 'USD',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $course,
                'amount' => 999,
                'currency' => 'JOD',
                'status' => 'failed',
                'paid_at' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'student_id' => $student->id,
                'course_id' => $otherCourse,
                'amount' => 200,
                'currency' => 'JOD',
                'status' => 'succeeded',
                'paid_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);

        Sanctum::actingAs($teacher);

        $res = $this->getJson('/api/instructor/analytics')->assertOk();

        $res->assertJsonPath('data.overview.succeeded_payments_count', 2);
        $res->assertJsonPath('data.overview.failed_payments_count', 1);
        $res->assertJsonCount(2, 'data.revenue_by_currency');
        $res->assertJsonPath('data.revenue_by_currency.0.currency', 'JOD');
        $res->assertJsonPath('data.revenue_by_currency.0.total', 100);
        $res->assertJsonPath('data.revenue_by_currency.1.currency', 'USD');
        $res->assertJsonPath('data.revenue_by_currency.1.total', 50);

        $this->getJson("/api/instructor/analytics?course_id={$otherCourse}")->assertNotFound();
    }
}