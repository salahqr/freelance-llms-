<?php

namespace Tests\Feature\Public;

use App\Models\Course;
use App\Models\CourseReview;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class HomeTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_get_the_landing_page_data_with_only_public_content(): void
    {
        $teacher = $this->user('teacher', 'Sarah Teacher');
        $pendingTeacher = $this->user('teacher', 'Pending Teacher', 'pending');
        $student = $this->user('student', 'Layla Student');

        $course = Course::forceCreate(['teacher_id' => $teacher->id, 'title' => 'Client Communication', 'level' => 'beginner', 'price' => 0, 'is_published' => true]);
        Course::forceCreate(['teacher_id' => $teacher->id, 'title' => 'Draft course', 'level' => 'beginner', 'price' => 10, 'is_published' => false]);
        Course::forceCreate(['teacher_id' => $pendingTeacher->id, 'title' => 'Hidden teacher course', 'level' => 'beginner', 'price' => 10, 'is_published' => true]);

        Lesson::forceCreate(['course_id' => $course->id, 'title' => 'Discovery calls', 'position' => 1, 'is_published' => true, 'duration_seconds' => 600]);
        Lesson::forceCreate(['course_id' => $course->id, 'title' => 'Draft lesson', 'position' => 2, 'is_published' => false, 'duration_seconds' => 300]);
        Enrollment::forceCreate(['student_id' => $student->id, 'course_id' => $course->id, 'status' => 'active', 'enrolled_at' => now()]);
        CourseReview::forceCreate(['student_id' => $student->id, 'course_id' => $course->id, 'rating' => 5, 'comment' => 'Very practical.']);

        $response = $this->getJson('/api/home')->assertOk()->assertJsonPath('success', true);

        $data = $response->json('data');
        $this->assertSame(['Client Communication'], array_column($data['courses'], 'title'));
        $this->assertSame(['Client Communication'], array_column($data['featured_courses'], 'title'));
        $this->assertSame(['Client Communication'], array_column($data['popular_courses'], 'title'));
        $this->assertSame(1, $data['featured_courses'][0]['lessons_count']);
        $this->assertSame(600, $data['featured_courses'][0]['duration_seconds']);
        $this->assertSame(1, $data['featured_courses'][0]['students_count']);
        $this->assertTrue($data['featured_courses'][0]['is_free']);
        $this->assertSame(['Sarah Teacher'], array_column($data['instructors'], 'name'));
        $this->assertArrayNotHasKey('email', $data['instructors'][0]);
        $this->assertSame('Very practical.', $data['reviews'][0]['comment']);
        $this->assertSame(['courses' => 1, 'instructors' => 1, 'students' => 1, 'reviews' => 1, 'lessons' => 1], $data['stats']);
    }

    private function user(string $role, string $name, string $approval = 'approved'): User
    {
        return User::forceCreate([
            'name' => $name,
            'email' => strtolower(str_replace(' ', '.', $name)).'.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => $role,
            'approval_status' => $role === 'teacher' ? $approval : null,
            'is_active' => true,
        ]);
    }
}
