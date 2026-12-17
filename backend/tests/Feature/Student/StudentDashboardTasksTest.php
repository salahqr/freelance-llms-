<?php

namespace Tests\Feature\Student;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudentDashboardTasksTest extends TestCase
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

    public function test_only_active_students_can_access_student_endpoints(): void
    {
        $this->getJson('/api/student/results')->assertUnauthorized();
        $this->getJson('/api/student/progress')->assertUnauthorized();

        $teacher = $this->createUser('teacher');
        Sanctum::actingAs($teacher);
        $this->getJson('/api/student/results')->assertForbidden();
        $this->getJson('/api/student/progress')->assertForbidden();

        $inactiveStudent = $this->createUser('student', ['is_active' => false]);
        Sanctum::actingAs($inactiveStudent);
        $this->getJson('/api/student/results')->assertForbidden();
    }

    public function test_results_expose_only_approved_instructor_grades_and_hide_ai_suggestions(): void
    {
        $teacher = $this->createUser('teacher');
        $student = $this->createUser('student');
        $otherStudent = $this->createUser('student');

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'PHP Fundamentals',
            'level' => 'beginner',
            'price' => 40,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $lessonId = DB::table('lessons')->insertGetId([
            'course_id' => $courseId,
            'title' => 'Variables',
            'position' => 1,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $assessment1 = DB::table('assessments')->insertGetId([
            'lesson_id' => $lessonId,
            'type' => 'quiz',
            'title' => 'Quiz 1',
            'passing_score' => 50,
            'max_grade' => 100,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $assessment2 = DB::table('assessments')->insertGetId([
            'lesson_id' => $lessonId,
            'type' => 'assignment',
            'title' => 'Assignment 1',
            'max_grade' => 50,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $gradedId = DB::table('submissions')->insertGetId([
            'assessment_id' => $assessment1,
            'student_id' => $student->id,
            'grade' => 0,
            'feedback' => 'Needs review on syntax.',
            'ai_suggested_grade' => 20,
            'ai_feedback' => 'Internal AI note',
            'status' => 'graded',
            'submitted_at' => now()->subDay(),
            'graded_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $pendingId = DB::table('submissions')->insertGetId([
            'assessment_id' => $assessment2,
            'student_id' => $student->id,
            'grade' => 45,
            'feedback' => 'Draft note not yet approved',
            'ai_suggested_grade' => 40,
            'status' => 'submitted',
            'submitted_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $otherSubmissionId = DB::table('submissions')->insertGetId([
            'assessment_id' => $assessment1,
            'student_id' => $otherStudent->id,
            'grade' => 90,
            'status' => 'graded',
            'submitted_at' => now(),
            'graded_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($student);

        $list = $this->getJson('/api/student/results')->assertOk();
        $list->assertJsonCount(2, 'data');
        $list->assertJsonPath('summary.graded_count', 1);
        $list->assertJsonPath('summary.pending_count', 1);
        $list->assertJsonPath('summary.average_grade', 0);

        $gradedDetail = $this->getJson("/api/student/results/{$gradedId}")->assertOk();
        $gradedDetail->assertJsonPath('data.grade', 0);
        $gradedDetail->assertJsonPath('data.grade_percent', 0);
        $gradedDetail->assertJsonPath('data.passed', false);
        $gradedDetail->assertJsonPath('data.feedback', 'Needs review on syntax.');
        $gradedDetail->assertJsonMissingPath('data.ai_suggested_grade');
        $gradedDetail->assertJsonMissingPath('data.ai_feedback');

        $pendingDetail = $this->getJson("/api/student/results/{$pendingId}")->assertOk();
        $pendingDetail->assertJsonPath('data.grade', null);
        $pendingDetail->assertJsonPath('data.feedback', null);

        $this->getJson("/api/student/results/{$otherSubmissionId}")->assertNotFound();
    }

    public function test_progress_endpoint_computes_completed_lessons_and_course_percentages(): void
    {
        $teacher = $this->createUser('teacher');
        $student = $this->createUser('student');

        $courseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'React Basics',
            'level' => 'beginner',
            'price' => 30,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $lesson1 = DB::table('lessons')->insertGetId([
            'course_id' => $courseId,
            'title' => 'JSX',
            'position' => 1,
            'duration_seconds' => 600,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('lessons')->insert([
            'course_id' => $courseId,
            'title' => 'Hooks',
            'position' => 2,
            'duration_seconds' => 900,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $enrollmentId = DB::table('enrollments')->insertGetId([
            'student_id' => $student->id,
            'course_id' => $courseId,
            'status' => 'active',
            'enrolled_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('lesson_progress')->insert([
            'enrollment_id' => $enrollmentId,
            'lesson_id' => $lesson1,
            'watched_seconds' => 600,
            'is_completed' => true,
            'completed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($student);

        $res = $this->getJson('/api/student/progress')->assertOk();
        $res->assertJsonPath('data.overview.enrolled_courses_count', 1);
        $res->assertJsonPath('data.overview.completed_lessons_count', 1);
        $res->assertJsonPath('data.overview.total_lessons_count', 2);
        $res->assertJsonPath('data.overview.overall_progress_percent', 50);
        $res->assertJsonPath('data.overview.total_watched_seconds', 600);
        $res->assertJsonCount(1, 'data.course_progress');
    }

    public function test_checkout_creates_succeeded_payment_and_enrollment_and_blocks_duplicates(): void
    {
        $teacher = $this->createUser('teacher');
        $student = $this->createUser('student');

        $paidCourseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'Advanced Laravel',
            'level' => 'advanced',
            'price' => 75.50,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $freeCourseId = DB::table('courses')->insertGetId([
            'teacher_id' => $teacher->id,
            'title' => 'Free Intro',
            'level' => 'beginner',
            'price' => 0,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Sanctum::actingAs($student);

        $this->postJson('/api/student/checkout', [
            'course_id' => $freeCourseId,
            'payment_method' => 'card',
        ])->assertStatus(422);

        $checkout = $this->postJson('/api/student/checkout', [
            'course_id' => $paidCourseId,
            'payment_method' => 'card',
            'currency' => 'JOD',
        ])->assertCreated();

        $checkout->assertJsonPath('data.payment.status', 'succeeded');
        $checkout->assertJsonPath('data.payment.amount', 75.5);
        $checkout->assertJsonPath('data.enrollment.status', 'active');

        $this->postJson('/api/student/checkout', [
            'course_id' => $paidCourseId,
            'payment_method' => 'card',
        ])->assertStatus(409);
    }
}