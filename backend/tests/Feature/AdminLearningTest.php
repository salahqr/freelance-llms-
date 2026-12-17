<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminLearningTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $role, string $name): User
    {
        return User::create(['name' => $name, 'email' => "$name@test.local", 'role' => $role,
            'password' => 'test-only', 'is_active' => true]);
    }

    public function test_access_and_filters(): void
    {
        $this->getJson('/api/admin/courses')->assertUnauthorized();
        $this->actingAs($this->user('student', 'Sam'))->getJson('/api/admin/enrollments')->assertForbidden();
        $admin = $this->user('admin', 'Admin');
        $this->actingAs($admin)->getJson('/api/admin/courses/99')->assertNotFound();
        $this->getJson('/api/admin/enrollments/99')->assertNotFound();
        $this->getJson('/api/admin/enrollments?status=other')->assertUnprocessable();
        $this->getJson('/api/admin/courses?min_price=5&max_price=2')->assertUnprocessable();
        $admin->update(['is_active' => false]);
        $this->getJson('/api/admin/courses')->assertForbidden();
    }

    public function test_course_sales_progress_and_privacy(): void
    {
        $this->actingAs($this->user('admin', 'Admin'));
        $teacher = $this->user('teacher', 'Teacher');
        $student = $this->user('student', 'Student');
        $other = $this->user('student', 'Other');
        $course = ['teacher_id' => $teacher->id, 'title' => 'Laravel', 'level' => 'beginner', 'is_published' => true];
        $id = DB::table('courses')->insertGetId($course);
        $studentCourse = ['student_id' => $student->id, 'course_id' => $id];
        $payment = DB::table('payments')->insertGetId($studentCourse + ['amount' => 15, 'status' => 'succeeded']);
        $enrollment = DB::table('enrollments')->insertGetId($studentCourse + ['payment_id' => $payment]);
        $url = "/api/admin/enrollments/$enrollment";
        $this->getJson($url)->assertOk()->assertJsonPath('data.progress', 0)->assertJsonPath('data.payment.amount', '15.00');
        foreach ([$student, $other] as $user) {
            DB::table('course_reviews')->insert(['student_id' => $user->id, 'course_id' => $id, 'rating' => 4]);
        }
        foreach (range(1, 5) as $position) {
            $lesson = DB::table('lessons')->insertGetId(['title' => "Lesson $position", 'course_id' => $id,
                'position' => $position, 'is_published' => $position <= 4]);
            if ($position === 1) {
                DB::table('lesson_progress')->insert(['lesson_id' => $lesson, 'enrollment_id' => $enrollment, 'is_completed' => true]);
                $quiz = DB::table('assessments')->insertGetId(['lesson_id' => $lesson, 'type' => 'quiz', 'title' => 'Quiz', 'max_grade' => 10]);
                foreach ([$student, $other] as $user) {
                    DB::table('submissions')->insert(['assessment_id' => $quiz, 'student_id' => $user->id, 'grade' => $user === $student ? 8 : 3]);
                }
            }
        }
        $this->getJson($url)->assertJsonPath('data.progress', 25)->assertJsonCount(1, 'data.results')->assertJsonPath('data.results.0.grade', '8.00');
        $this->getJson('/api/admin/enrollments?search=Student')->assertOk()->assertJsonPath('data.0.progress', 25);
        $free = DB::table('enrollments')->insertGetId(['student_id' => $other->id, 'course_id' => $id]);
        $this->getJson("/api/admin/enrollments/$free")->assertOk()->assertJsonPath('data.payment', null);
        $this->getJson("/api/admin/courses/$id")->assertOk()->assertJsonPath('data.payments.0.total', 15);
        $this->patchJson("/api/admin/courses/$id/unpublish", ['price' => 0])->assertUnprocessable();
        for ($i = 0; $i < 2; $i++) {
            $this->patchJson("/api/admin/courses/$id/unpublish")->assertOk()->assertJsonPath('data.is_published', false);
        }
        $this->getJson('/api/admin/courses?published=1')->assertJsonCount(0, 'data');
        $this->assertDatabaseCount('lessons', 5);
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseCount('enrollments', 2);
        $second = DB::table('courses')->insertGetId($course);
        DB::table('payments')->where('id', $payment)->update(['course_id' => $second]);
        $this->getJson($url)->assertJsonPath('data.payment', null);
        DB::table('courses')->insert(array_fill(0, 10, $course));
        $this->getJson('/api/admin/courses?published=1&page=2&search=Teacher')->assertOk()->assertJsonCount(1, 'data');
    }
}
