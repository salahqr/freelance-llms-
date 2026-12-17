<?php

namespace Tests\Feature\Api\Admin;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\InstructorReview;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminInstructorsTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->admin()->create();
    }

    private function course(User $teacher, array $overrides = []): Course
    {
        return Course::query()->create(array_merge([
            'teacher_id' => $teacher->id,
            'title' => 'Course '.fake()->unique()->numerify('###'),
            'level' => 'beginner',
            'price' => 25,
            'is_published' => true,
        ], $overrides));
    }

    public function test_index_scopes_teachers_and_calculates_unfiltered_counts_and_enrollment_metrics(): void
    {
        $admin = $this->admin();
        $teacher = User::factory()->teacher()->create(['name' => 'Ada Instructor', 'specialization' => 'Math']);
        $pending = User::factory()->teacher()->create(['approval_status' => 'pending', 'is_active' => false]);
        $rejected = User::factory()->teacher()->create(['approval_status' => 'rejected', 'is_active' => true]);
        User::factory()->create(['name' => 'Student', 'role' => 'student']);

        $student = User::factory()->create(['role' => 'student']);
        $firstCourse = $this->course($teacher);
        $secondCourse = $this->course($teacher, ['is_published' => false]);
        Enrollment::query()->create(['student_id' => $student->id, 'course_id' => $firstCourse->id, 'status' => 'active']);
        Enrollment::query()->create(['student_id' => $student->id, 'course_id' => $secondCourse->id, 'status' => 'completed']);
        InstructorReview::query()->create(['student_id' => $student->id, 'teacher_id' => $teacher->id, 'rating' => 4, 'comment' => 'Clear lessons']);

        $response = $this->actingAs($admin)->getJson('/api/admin/instructors?approval_status=pending&per_page=1')->assertOk();

        $response->assertJsonPath('statistics.total', 3)
            ->assertJsonPath('statistics.approved', 1)
            ->assertJsonPath('statistics.pending', 1)
            ->assertJsonPath('statistics.rejected', 1)
            ->assertJsonPath('statistics.inactive', 1)
            ->assertJsonPath('pagination.total', 1)
            ->assertJsonPath('data.0.id', $pending->id);

        $list = $this->actingAs($admin)->getJson('/api/admin/instructors?search=Ada')->assertOk();
        $list->assertJsonPath('data.0.courses_count', 2)
            ->assertJsonPath('data.0.students_count', 1)
            ->assertJsonPath('data.0.enrollments_count', 2)
            ->assertJsonPath('data.0.instructor_reviews_received_avg_rating', 4);
    }

    public function test_detail_reports_course_sales_once_by_currency_and_only_instructor_reviews(): void
    {
        $admin = $this->admin();
        $teacher = User::factory()->teacher()->create();
        $student = User::factory()->create(['role' => 'student']);
        $course = $this->course($teacher);
        $payment = Payment::query()->create(['student_id' => $student->id, 'course_id' => $course->id, 'amount' => 25, 'currency' => 'JOD', 'status' => 'succeeded', 'transaction_id' => 'unique-sale-1']);
        Enrollment::query()->create(['student_id' => $student->id, 'course_id' => $course->id, 'payment_id' => $payment->id, 'status' => 'completed']);
        Payment::query()->create(['student_id' => $student->id, 'course_id' => $course->id, 'amount' => 99, 'currency' => 'USD', 'status' => 'refunded', 'transaction_id' => 'refunded-sale']);
        InstructorReview::query()->create(['student_id' => $student->id, 'teacher_id' => $teacher->id, 'rating' => 5, 'comment' => 'Excellent']);

        $response = $this->actingAs($admin)->getJson("/api/admin/instructors/{$teacher->id}")->assertOk();

        $response->assertJsonPath('data.statistics.unique_students', 1)
            ->assertJsonPath('data.statistics.total_enrollments', 1)
            ->assertJsonPath('data.statistics.average_rating', 5)
            ->assertJsonPath('data.courses.0.completion_rate', 100)
            ->assertJsonPath('data.courses.0.revenue.0.currency', 'JOD')
            ->assertJsonPath('data.courses.0.revenue.0.total', 25)
            ->assertJsonMissingPath('data.courses.0.revenue.1')
            ->assertJsonMissingPath('data.courses.0.payments.0.payment_method')
            ->assertJsonPath('data.recent_reviews.0.comment', 'Excellent');
    }

    public function test_approval_is_conditional_and_never_changes_a_student_or_a_decided_request(): void
    {
        $admin = $this->admin();
        $teacher = User::factory()->teacher()->create(['approval_status' => 'pending']);
        $student = User::factory()->create(['role' => 'student']);

        $this->actingAs($admin)->patchJson("/api/admin/instructors/{$teacher->id}/approval", ['approval_status' => 'approved'])
            ->assertOk()->assertJsonPath('data.approval_status', 'approved');
        $this->actingAs($admin)->patchJson("/api/admin/instructors/{$teacher->id}/approval", ['approval_status' => 'rejected'])
            ->assertStatus(409);
        $this->assertSame('approved', $teacher->fresh()->approval_status);

        $this->actingAs($admin)->patchJson("/api/admin/instructors/{$student->id}/approval", ['approval_status' => 'approved'])
            ->assertNotFound();
        $this->assertSame('student', $student->fresh()->role);
        $this->assertNull($student->fresh()->approval_status);
    }

    public function test_status_change_does_not_change_the_application_decision(): void
    {
        $admin = $this->admin();
        $teacher = User::factory()->teacher()->create(['approval_status' => 'rejected', 'is_active' => false]);

        $this->actingAs($admin)->patchJson("/api/admin/instructors/{$teacher->id}/status", ['is_active' => true])
            ->assertOk()->assertJsonPath('data.is_active', true)->assertJsonPath('data.approval_status', 'rejected');
        $this->assertSame('rejected', $teacher->fresh()->approval_status);

        $this->actingAs($admin)->patchJson("/api/admin/instructors/{$teacher->id}/status", ['is_active' => false, 'role' => 'admin'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');
        $this->assertSame('teacher', $teacher->fresh()->role);
    }

    public function test_instructor_endpoints_enforce_auth_admin_scope_and_validation(): void
    {
        $teacher = User::factory()->teacher()->create();
        $this->getJson('/api/admin/instructors')->assertUnauthorized();
        $this->actingAs(User::factory()->create(['role' => 'student']))->getJson('/api/admin/instructors')->assertForbidden();
        $this->actingAs($this->admin())->getJson('/api/admin/instructors/99999')->assertNotFound();
        $this->actingAs($this->admin())->getJson('/api/admin/instructors?approval_status=disabled')->assertUnprocessable();
        $this->actingAs($this->admin())->patchJson("/api/admin/instructors/{$teacher->id}/approval", ['approval_status' => 'approved', 'role' => 'admin'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');
    }
}
