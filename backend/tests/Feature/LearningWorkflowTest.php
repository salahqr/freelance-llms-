<?php

namespace Tests\Feature;

use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LearningWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private function account(string $role, string $name): User
    {
        return User::create(['role' => $role, 'name' => $name, 'email' => "$name@test.local", 'password' => 'test-only',
            'specialization' => 'Design', 'approval_status' => $role === 'teacher' ? 'approved' : null, 'is_active' => true]);
    }

    public function test_directory_and_enrolled_quiz_grading(): void
    {
        $teacher = $this->account('teacher', 'Sarah');
        $other = $this->account('teacher', 'Other');
        $student = $this->account('student', 'Layla');
        $course = $teacher->courses()->create(['title' => 'Branding', 'level' => 'beginner', 'is_published' => true]);
        $lesson = $course->lessons()->create(['title' => 'Color', 'position' => 1, 'is_published' => true]);
        $this->getJson('/api/instructors?search=Sarah&specialization=Design')->assertOk()->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.email');
        $this->getJson("/api/instructors/$teacher->id")->assertOk()->assertJsonCount(1, 'data.courses');
        $this->getJson("/api/instructors/$student->id")->assertNotFound();
        $this->getJson('/api/student/assessments')->assertUnauthorized();
        $t = '/api/instructor/assessments';
        $s = '/api/student/assessments';
        $body = ['title' => 'Colors', 'lesson_id' => $lesson->id, 'is_published' => true, 'type' => 'quiz',
            'questions' => [['id' => 'q1', 'type' => 'mcq', 'options' => ['red', 'blue'], 'correct_answer' => 'red', 'points' => 2, 'question' => 'Pick red']]];
        $this->actingAs($other)->postJson($t, $body)->assertNotFound();
        $id = $this->actingAs($teacher)->postJson($t, $body)->assertOk()->json('data.id');
        $this->getJson($t)->assertOk()->assertJsonPath('data.0.questions_count', 1);
        $this->actingAs($other)->getJson("$t/$id")->assertNotFound();
        $this->actingAs($student)->getJson("$s/$id")->assertNotFound();
        $this->getJson($t)->assertForbidden();
        $student->enrollments()->create(['course_id' => $course->id, 'status' => 'active']);
        $this->getJson("$s/$id")->assertOk()->assertJsonMissingPath('data.questions.0.correct_answer');
        $this->postJson("$s/$id/start")->assertOk();
        $this->postJson("$s/$id/start")->assertOk();
        $this->assertDatabaseCount('submissions', 1);
        $this->postJson("$s/$id/submit", ['answers' => ['q1' => 'red']])->assertOk();
        $this->postJson("$s/$id/submit", ['answers' => ['q1' => 'red']])->assertConflict();
        $this->getJson("$s?status=submitted")->assertJsonCount(1, 'data');
        $url = '/api/instructor/submissions/'.Submission::first()->id;
        $this->actingAs($other)->getJson($url)->assertNotFound();
        $this->actingAs($teacher)->getJson('/api/instructor/submissions')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson($url)->assertOk()->assertJsonPath('data.assessment_detail.questions.0.correct_answer', 'red');
        $this->patchJson("$url/grade", ['status' => 'graded', 'grade' => 3])->assertUnprocessable();
        $this->patchJson("$url/grade", ['status' => 'graded', 'grade' => 2])->assertOk();
        $this->deleteJson("$t/$id")->assertConflict();
        $this->actingAs($student)->getJson("$s/$id")->assertJsonPath('data.submission.grade', '2.00');
    }

    public function test_private_assignment_and_revision(): void
    {
        Storage::fake('local');
        $teacher = $this->account('teacher', 'Sarah');
        $student = $this->account('student', 'Layla');
        $course = $teacher->courses()->create(['title' => 'Writing', 'level' => 'beginner', 'is_published' => true]);
        $lesson = $course->lessons()->create(['title' => 'Draft', 'position' => 1, 'is_published' => true]);
        $student->enrollments()->create(['course_id' => $course->id, 'status' => 'active']);
        $body = ['title' => 'Brief', 'lesson_id' => $lesson->id, 'is_published' => true, 'type' => 'assignment', 'max_grade' => 10, 'requirements' => 'Write', 'model_answer' => 'private'];
        $id = $this->actingAs($teacher)->postJson('/api/instructor/assessments', $body)->assertOk()->json('data.id');
        $url = "/api/student/assessments/$id";
        $this->actingAs($student)->getJson($url)->assertJsonMissingPath('data.model_answer');
        $this->postJson("$url/submit", ['file' => UploadedFile::fake()->create('work.pdf', 5, 'application/pdf')])->assertOk();
        $row = Submission::first();
        Storage::disk('local')->assertExists($row->file_path);
        $review = "/api/instructor/submissions/$row->id";
        $this->actingAs($teacher)->getJson("$review/attachment")->assertDownload();
        $this->patchJson("$review/grade", ['status' => 'returned', 'feedback' => 'Revise'])->assertOk();
        $this->actingAs($student)->postJson("$url/submit", ['content' => 'Revised'])->assertOk();
        $this->assertDatabaseCount('submissions',1);
    }
}
