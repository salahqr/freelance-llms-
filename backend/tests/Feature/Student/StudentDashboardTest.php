<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
    }

    public function test_student_area_needs_an_active_student(): void
    {
        $this->getJson('/api/student/dashboard')->assertUnauthorized();

        $this->actingAs(User::factory()->teacher()->create())->getJson('/api/student/dashboard')->assertForbidden();

        $this->actingAs(User::factory()->inactive()->create())->getJson('/api/student/dashboard')->assertForbidden();
    }

    public function test_dashboard_summarises_the_students_learning(): void
    {
        $teacher = User::factory()->teacher()->create();
        $student = User::factory()->create();

        $active = Course::forceCreate(['teacher_id' => $teacher->id, 'title' => 'Client Communication', 'level' => 'beginner', 'price' => 0, 'is_published' => true]);
        $done = Course::forceCreate(['teacher_id' => $teacher->id, 'title' => 'Pricing Basics', 'level' => 'beginner', 'price' => 0, 'is_published' => true]);
        Course::forceCreate(['teacher_id' => $teacher->id, 'title' => 'Proposal Writing', 'level' => 'beginner', 'price' => 0, 'is_published' => true]);

        $first = Lesson::forceCreate(['course_id' => $active->id, 'title' => 'Discovery calls', 'position' => 1, 'is_published' => true, 'duration_seconds' => 600]);
        Lesson::forceCreate(['course_id' => $active->id, 'title' => 'Follow-ups', 'position' => 2, 'is_published' => true, 'duration_seconds' => 600]);
        $doneLesson = Lesson::forceCreate(['course_id' => $done->id, 'title' => 'Day rates', 'position' => 1, 'is_published' => true, 'duration_seconds' => 600]);

        $activeEnrollment = Enrollment::forceCreate(['student_id' => $student->id, 'course_id' => $active->id, 'status' => 'active', 'enrolled_at' => now()]);
        $doneEnrollment = Enrollment::forceCreate(['student_id' => $student->id, 'course_id' => $done->id, 'status' => 'completed', 'enrolled_at' => now(), 'completed_at' => now()]);

        LessonProgress::forceCreate(['enrollment_id' => $activeEnrollment->id, 'lesson_id' => $first->id, 'watched_seconds' => 600, 'is_completed' => true, 'completed_at' => now()]);
        LessonProgress::forceCreate(['enrollment_id' => $doneEnrollment->id, 'lesson_id' => $doneLesson->id, 'watched_seconds' => 600, 'is_completed' => true, 'completed_at' => now()]);

        $this->actingAs($student)->getJson('/api/student/dashboard')
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('data.stats.enrolled_courses', 2)
            ->assertJsonPath('data.stats.completed_courses', 1)
            ->assertJsonPath('data.stats.in_progress_courses', 1)
            ->assertJsonPath('data.stats.completed_lessons', 2)
            ->assertJsonPath('data.stats.total_lessons', 3)
            ->assertJsonPath('data.stats.overall_percent', 67)
            ->assertJsonPath('data.continue_learning.0.next_lesson.title', 'Follow-ups')
            ->assertJsonPath('data.recommendations.0.title', 'Proposal Writing')
            ->assertJsonCount(2, 'data.recent_lessons')
            ->assertJsonStructure(['data' => [
                'stats' => ['pending_assessments', 'average_score'],
                'continue_learning' => [['course' => ['title'], 'progress' => ['percent']]],
                'upcoming_assessments', 'activity' => [['week', 'lessons', 'assessments']],
                'recent_lessons' => [['completed_at', 'lesson' => ['title'], 'course' => ['title']]],
                'scores',
            ]]);
    }
}
