<?php

namespace Tests\Feature\Instructor;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class InstructorStudentsTest extends TestCase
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

    public function test_guest_and_non_approved_instructors_cannot_access_endpoints(): void
    {
        $this->getJson('/api/instructor/students')->assertUnauthorized();

        $student = $this->createUser('student');
        Sanctum::actingAs($student);
        $this->getJson('/api/instructor/students')->assertForbidden();

        $pendingTeacher = $this->createUser('teacher', ['approval_status' => 'pending']);
        Sanctum::actingAs($pendingTeacher);
        $this->getJson('/api/instructor/students')->assertForbidden();

        $inactiveTeacher = $this->createUser('teacher', ['is_active' => false]);
        Sanctum::actingAs($inactiveTeacher);
        $this->getJson('/api/instructor/students')->assertForbidden();
    }

    public function test_instructor_sees_only_own_students_and_progress_and_distinguishes_zero_grade(): void
    {
        $teacherA = $this->createUser('teacher');
        $teacherB = $this->createUser('teacher');
        $studentA = $this->createUser('student', ['name' => 'Ali Student']);
        $studentB = $this->createUser('student', ['name' => 'Other Student']);

        $courseA = DB::table('courses')->insertGetId([
            'teacher_id' => $teacherA->id,
            'title' => 'Laravel Mastery',
            'level' => 'intermediate',
            'price' => 50,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $courseB = DB::table('courses')->insertGetId([
            'teacher_id' => $teacherB->id,
            'title' => 'Other Course',
            'level' => 'beginner',
            'price' => 30,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $lesson1 = DB::table('lessons')->insertGetId([
            'course_id' => $courseA,
            'title' => 'Intro',
            'position' => 1,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $lesson2 = DB::table('lessons')->insertGetId([
            'course_id' => $courseA,
            'title' => 'Routing',
            'position' => 2,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $enrollmentA = DB::table('enrollments')->insertGetId([
            'student_id' => $studentA->id,
            'course_id' => $courseA,
            'status' => 'active',
            'enrolled_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('enrollments')->insert([
            'student_id' => $studentB->id,
            'course_id' => $courseB,
            'status' => 'active',
            'enrolled_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('lesson_progress')->insert([
            'enrollment_id' => $enrollmentA,
            'lesson_id' => $lesson1,
            'watched_seconds' => 300,
            'is_completed' => true,
            'completed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $assessmentId = DB::table('assessments')->insertGetId([
            'lesson_id' => $lesson1,
            'type' => 'quiz',
            'title' => 'Quiz 1',
            'max_grade' => 100,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('submissions')->insert([
            'assessment_id' => $assessmentId,
            'student_id' => $studentA->id,
            'grade' => 0,
            'status' => 'graded',
            'submitted_at' => now(),
            'graded_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($teacherA);

        $listResponse = $this->getJson('/api/instructor/students')->assertOk();
        $listResponse->assertJsonCount(1, 'data');
        $listResponse->assertJsonPath('data.0.id', $studentA->id);
        $listResponse->assertJsonPath('data.0.progress_percent', 50);
        $listResponse->assertJsonPath('data.0.average_grade', 0);

        $detailResponse = $this->getJson("/api/instructor/students/{$studentA->id}")->assertOk();
        $detailResponse->assertJsonPath('data.stats.overall_progress_percent', 50);
        $detailResponse->assertJsonPath('data.stats.average_grade', 0);
        $detailResponse->assertJsonCount(1, 'data.submissions');

        $this->getJson("/api/instructor/students/{$studentB->id}")->assertNotFound();
    }
}