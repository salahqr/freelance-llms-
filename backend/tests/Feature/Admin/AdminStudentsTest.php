<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminStudentsTest extends TestCase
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

    public function test_guest_cannot_access_admin_students_endpoints(): void
    {
        $this->getJson('/api/admin/students')->assertStatus(401);
        $this->getJson('/api/admin/students/1')->assertStatus(401);
        $this->patchJson('/api/admin/students/1/status', ['is_active' => false])->assertStatus(401);
    }

    public function test_non_admin_and_inactive_admin_receive_403(): void
    {
        $student = $this->makeUser(['role' => 'student']);
        Sanctum::actingAs($student);
        $this->getJson('/api/admin/students')->assertStatus(403);

        $inactiveAdmin = $this->makeUser(['role' => 'admin', 'is_active' => false]);
        Sanctum::actingAs($inactiveAdmin);
        $this->getJson('/api/admin/students')->assertStatus(403);
    }

    public function test_deactivate_and_reactivate_student_preserves_records_and_rejects_teacher(): void
    {
        $admin = $this->makeUser(['role' => 'admin']);
        $teacher = $this->makeUser(['role' => 'teacher', 'is_active' => true]);
        $student = $this->makeUser(['role' => 'student', 'is_active' => true]);

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'Laravel Basics',
            'level' => 'beginner',
            'price' => 20.00,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $paymentId = DB::table('payments')->insertGetId([
            'student_id' => $student->id,
            'course_id' => $courseId,
            'amount' => 20.00,
            'currency' => 'JOD',
            'payment_method' => 'card',
            'transaction_id' => 'txn_student_1',
            'status' => 'succeeded',
            'paid_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('enrollments')->insert([
            'student_id' => $student->id,
            'course_id' => $courseId,
            'payment_id' => $paymentId,
            'status' => 'active',
            'enrolled_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        $this->patchJson("/api/admin/students/{$teacher->id}/status", ['is_active' => false])
            ->assertStatus(404);

        $this->assertTrue((bool) $teacher->fresh()->is_active);

        $this->patchJson("/api/admin/students/{$student->id}/status", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseHas('enrollments', ['student_id' => $student->id, 'course_id' => $courseId]);
        $this->assertDatabaseHas('payments', ['student_id' => $student->id, 'id' => $paymentId]);

        $this->patchJson("/api/admin/students/{$student->id}/status", ['is_active' => true])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);
    }

    public function test_distinguishes_zero_grade_from_missing_grades(): void
    {
        $admin = $this->makeUser(['role' => 'admin']);
        $teacher = $this->makeUser(['role' => 'teacher']);
        $studentNoGrades = $this->makeUser(['name' => 'No Grades', 'role' => 'student']);
        $studentZeroGrade = $this->makeUser(['name' => 'Zero Grade', 'role' => 'student']);

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'PHP Core',
            'level' => 'beginner',
            'price' => 15.00,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $lessonId = DB::table('lessons')->insertGetId([
            'course_id' => $courseId,
            'title' => 'Intro',
            'position' => 1,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $assessmentId = DB::table('assessments')->insertGetId([
            'lesson_id' => $lessonId,
            'type' => 'quiz',
            'title' => 'Quiz 1',
            'max_grade' => 50.00,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('submissions')->insert([
            'assessment_id' => $assessmentId,
            'student_id' => $studentZeroGrade->id,
            'grade' => 0.00,
            'status' => 'graded',
            'submitted_at' => now(),
            'graded_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($admin);

        $this->getJson("/api/admin/students/{$studentNoGrades->id}")
            ->assertOk()
            ->assertJsonPath('data.stats.average_grade', null);

        $this->getJson("/api/admin/students/{$studentZeroGrade->id}")
            ->assertOk()
            ->assertJsonPath('data.stats.average_grade', 0);
    }

    public function test_missing_student_returns_404_and_invalid_status_returns_422(): void
    {
        $admin = $this->makeUser(['role' => 'admin']);
        $student = $this->makeUser(['role' => 'student']);

        Sanctum::actingAs($admin);

        $this->getJson('/api/admin/students/999999')->assertStatus(404);

        $this->patchJson("/api/admin/students/{$student->id}/status", ['is_active' => 'invalid'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['is_active']);
    }
}