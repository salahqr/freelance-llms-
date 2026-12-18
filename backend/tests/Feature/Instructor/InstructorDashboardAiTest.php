<?php

namespace Tests\Feature\Instructor;

use App\Models\Assessment;
use App\Models\Course;
use App\Models\CourseReview;
use App\Models\Enrollment;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Instructor dashboard, AI assessment generator and AI grading suggestions. Gemini is faked: no real API calls. */
class InstructorDashboardAiTest extends TestCase
{
    use RefreshDatabase;

    private User $teacher;

    private User $otherTeacher;

    private User $student;

    private Lesson $lesson;

    private Lesson $otherLesson;

    private Assessment $quiz;

    private Submission $pending;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.gemini.key' => 'test-key', 'services.gemini.model' => 'gemini-test']);

        $this->teacher = $this->user('teacher', 'Sarah Teacher');
        $this->otherTeacher = $this->user('teacher', 'Other Teacher');
        $this->student = $this->user('student', 'Layla Student');

        $course = Course::forceCreate(['teacher_id' => $this->teacher->id, 'title' => 'Client Communication', 'level' => 'beginner', 'price' => 50, 'is_published' => true]);
        $otherCourse = Course::forceCreate(['teacher_id' => $this->otherTeacher->id, 'title' => 'Other Course', 'level' => 'beginner', 'price' => 20, 'is_published' => true]);

        $this->lesson = Lesson::forceCreate(['course_id' => $course->id, 'title' => 'Discovery calls', 'position' => 1, 'is_published' => true,
            'content' => "## The Discovery Call Framework\nListen first, ask about goals, budget and scope, then confirm everything in writing."]);
        $this->otherLesson = Lesson::forceCreate(['course_id' => $otherCourse->id, 'title' => 'Not yours', 'position' => 1, 'is_published' => true, 'content' => 'Secret']);

        Enrollment::forceCreate(['student_id' => $this->student->id, 'course_id' => $course->id, 'status' => 'active', 'enrolled_at' => now()]);
        Payment::forceCreate(['student_id' => $this->student->id, 'course_id' => $course->id, 'amount' => 50, 'currency' => 'JOD', 'status' => 'succeeded', 'paid_at' => now()]);
        Payment::forceCreate(['student_id' => $this->student->id, 'course_id' => $course->id, 'amount' => 10, 'currency' => 'USD', 'status' => 'succeeded', 'paid_at' => now()]);
        Payment::forceCreate(['student_id' => $this->student->id, 'course_id' => $course->id, 'amount' => 99, 'currency' => 'JOD', 'status' => 'failed', 'paid_at' => now()]);
        Payment::forceCreate(['student_id' => $this->student->id, 'course_id' => $otherCourse->id, 'amount' => 20, 'currency' => 'JOD', 'status' => 'succeeded', 'paid_at' => now()]);
        CourseReview::forceCreate(['student_id' => $this->student->id, 'course_id' => $course->id, 'rating' => 4, 'comment' => 'Very practical.']);

        // Quiz: one multiple choice (2 points, automatic) + one short answer (4 points, judged by the AI).
        $this->quiz = Assessment::forceCreate(['lesson_id' => $this->lesson->id, 'type' => 'quiz', 'title' => 'Discovery quiz', 'max_grade' => 6, 'passing_score' => 60, 'is_published' => true,
            'questions' => [
                ['id' => 'q1', 'type' => 'mcq', 'question' => 'What comes first?', 'options' => ['Listen', 'Quote'], 'correct_answer' => 'Listen', 'points' => 2],
                ['id' => 'q2', 'type' => 'short_answer', 'question' => 'Why ask about goals?', 'options' => [], 'correct_answer' => 'To understand the need.', 'keywords' => ['goal', 'need'], 'points' => 4],
            ]]);

        $this->pending = Submission::forceCreate(['assessment_id' => $this->quiz->id, 'student_id' => $this->student->id, 'status' => 'submitted', 'submitted_at' => now(),
            'answers' => ['q1' => 'Listen', 'q2' => 'To learn what the client needs.']]);

        $graded = $this->user('student', 'Graded Student');
        Submission::forceCreate(['assessment_id' => $this->quiz->id, 'student_id' => $graded->id, 'status' => 'graded', 'grade' => 3, 'submitted_at' => now()->subDay(), 'graded_at' => now(),
            'answers' => ['q1' => 'Listen', 'q2' => 'Goals']]);
    }

    private function user(string $role, string $name): User
    {
        return User::forceCreate([
            'name' => $name,
            'email' => strtolower(str_replace(' ', '.', $name)).'.'.uniqid().'@example.com',
            'password' => Hash::make('password'),
            'role' => $role,
            'approval_status' => $role === 'teacher' ? 'approved' : null,
            'is_active' => true,
        ]);
    }

    /** Fakes Gemini answers (in order) whose text is the given JSON. */
    private function fakeGemini(array|string ...$answers): void
    {
        Http::fake(['generativelanguage.googleapis.com/*' => Http::sequence(array_map(fn ($answer) => Http::response([
            'candidates' => [['content' => ['parts' => [['text' => is_string($answer) ? $answer : json_encode($answer)]]]]],
        ]), $answers))]);
    }

    public function test_routes_need_an_approved_active_instructor(): void
    {
        $this->getJson('/api/instructor/dashboard')->assertUnauthorized();

        Sanctum::actingAs($this->student);
        $this->getJson('/api/instructor/dashboard')->assertForbidden();
        $this->postJson('/api/instructor/assessments/generate', ['lesson_id' => $this->lesson->id, 'type' => 'quiz', 'difficulty' => 'beginner'])->assertForbidden();

        Sanctum::actingAs($this->user('teacher', 'Pending Teacher')->forceFill(['approval_status' => 'pending']));
        $this->getJson('/api/instructor/dashboard')->assertForbidden();
    }

    public function test_dashboard_counts_only_the_instructors_own_data(): void
    {
        Sanctum::actingAs($this->teacher);

        $response = $this->getJson('/api/instructor/dashboard')->assertOk()
            ->assertJsonPath('data.stats.total_courses', 1)
            ->assertJsonPath('data.stats.total_students', 1)
            ->assertJsonPath('data.stats.pending_submissions', 1)
            ->assertJsonPath('data.stats.average_score', 50)
            ->assertJsonStructure(['data' => ['enrollment_trend', 'revenue_trend', 'course_performance', 'assessment_performance' => [['title', 'submissions', 'average']], 'recent_activity', 'recent_reviews']]);

        // Succeeded JOD payments of the instructor's own courses only; other currencies are listed apart.
        $this->assertEquals(50, $response->json('data.stats.gross_sales'));
        $this->assertContains(['currency' => 'USD', 'total' => 10], $response->json('data.stats.earnings_by_currency'));
        $this->assertEquals(50, collect($response->json('data.revenue_trend'))->sum('value'));
        $this->assertSame('Very practical.', $response->json('data.recent_reviews.0.comment'));
        $this->assertNotContains('Other Course', collect($response->json('data.course_performance'))->pluck('title')->all());
    }

    public function test_generator_lists_only_own_lessons_and_shows_their_content(): void
    {
        Sanctum::actingAs($this->teacher);

        $courses = $this->getJson('/api/instructor/assessments/generate/lessons')->assertOk()->json('data.courses');
        $this->assertSame(['Client Communication'], array_column($courses, 'title'));
        $this->assertSame('Discovery calls', $courses[0]['lessons'][0]['title']);

        $this->getJson("/api/instructor/assessments/generate/lessons/{$this->lesson->id}")->assertOk()->assertJsonPath('data.title', 'Discovery calls');
        $this->getJson("/api/instructor/assessments/generate/lessons/{$this->otherLesson->id}")->assertNotFound();
    }

    public function test_generates_unsaved_quiz_and_assignment_drafts_from_the_lesson(): void
    {
        $this->fakeGemini([
            'title' => 'Discovery Call Quiz', 'description' => 'Checks the lesson.', 'questions' => [
                ['type' => 'mcq', 'question' => 'What comes first?', 'options' => ['Listen', 'Quote', 'Invoice', 'Wait'], 'correct_answer' => 'Listen', 'explanation' => 'Listen first.'],
                ['type' => 'true_false', 'question' => 'Agreements should be written.', 'options' => ['True', 'False'], 'correct_answer' => 'true', 'explanation' => 'Always confirm.'],
                ['type' => 'short_answer', 'question' => 'Why ask questions?', 'options' => [], 'correct_answer' => 'To understand goals.', 'keywords' => ['goal', 'need'], 'explanation' => 'Context.'],
                ['type' => 'mcq', 'question' => 'Broken: answer not in options', 'options' => ['A', 'B'], 'correct_answer' => 'C', 'explanation' => '-'],
            ],
        ], [
            'title' => 'Plan a discovery call', 'description' => 'Apply the lesson.', 'requirements' => "Write questions\nWrite a summary",
            'deliverables' => 'A document', 'evaluation_criteria' => "Clarity (50%)\nRelevance (50%)", 'model_answer' => 'A strong plan…', 'max_grade' => 100,
        ]);

        Sanctum::actingAs($this->teacher);
        $response = $this->postJson('/api/instructor/assessments/generate', [
            'lesson_id' => $this->lesson->id, 'type' => 'both', 'difficulty' => 'intermediate', 'question_count' => 3,
        ])->assertOk();

        // The broken question is dropped; the rest are cleaned and numbered.
        $quiz = $response->json('data.quiz');
        $this->assertSame(['q1', 'q2', 'q3'], array_column($quiz['questions'], 'id'));
        $this->assertSame('True', $quiz['questions'][1]['correct_answer']);
        $this->assertFalse($quiz['is_published']);
        $this->assertTrue($quiz['created_by_ai']);
        $response->assertJsonPath('data.assignment.title', 'Plan a discovery call')->assertJsonPath('data.source.lesson_id', $this->lesson->id);

        // The lesson text went to Gemini with the key in a header, never in the URL.
        Http::assertSent(fn (Request $request) => str_contains($request->body(), 'The Discovery Call Framework')
            && $request->hasHeader('x-goog-api-key', 'test-key') && ! str_contains($request->url(), 'test-key'));

        // Nothing is saved: the instructor reviews and saves the drafts.
        $this->assertSame(0, Assessment::where('created_by_ai', true)->count());
    }

    public function test_generator_validates_input_checks_ownership_and_reports_ai_failures(): void
    {
        Sanctum::actingAs($this->teacher);
        $this->fakeGemini('this is not json');

        $this->postJson('/api/instructor/assessments/generate', ['type' => 'exam', 'difficulty' => 'hard', 'question_count' => 50])
            ->assertStatus(422)->assertJsonValidationErrors(['lesson_id', 'type', 'difficulty', 'question_count']);
        $this->postJson('/api/instructor/assessments/generate', ['lesson_id' => $this->otherLesson->id, 'type' => 'quiz', 'difficulty' => 'beginner'])->assertNotFound();
        Http::assertNothingSent();

        $this->postJson('/api/instructor/assessments/generate', ['lesson_id' => $this->lesson->id, 'type' => 'quiz', 'difficulty' => 'beginner', 'question_count' => 3])
            ->assertStatus(503)->assertJsonPath('message', 'The AI returned an unexpected answer. Please try again.');

        config(['services.gemini.key' => '']);
        $this->postJson('/api/instructor/assessments/generate', ['lesson_id' => $this->lesson->id, 'type' => 'quiz', 'difficulty' => 'beginner', 'question_count' => 3])->assertStatus(503);
    }

    public function test_ai_grading_saves_only_a_suggestion(): void
    {
        $this->fakeGemini(['suggested_grade' => 3, 'feedback' => 'Clear answer.', 'strengths' => ['Uses the client goal'], 'improvements' => ['Give an example']]);

        Sanctum::actingAs($this->teacher);
        $response = $this->postJson("/api/instructor/submissions/{$this->pending->id}/ai-grade")->assertOk();

        // 2 automatic points for the multiple choice + 3 suggested by the AI for the short answer.
        $this->assertEquals(5, $response->json('data.ai_suggested_grade'));
        $this->assertStringContainsString('Strengths:', $response->json('data.ai_feedback'));

        // Student details never reach Gemini.
        Http::assertSent(fn (Request $request) => ! str_contains($request->body(), $this->student->email) && ! str_contains($request->body(), $this->student->name));

        // The final grade stays empty until the instructor approves it.
        $this->pending->refresh();
        $this->assertEquals(5, $this->pending->ai_suggested_grade);
        $this->assertNull($this->pending->grade);
        $this->assertSame('submitted', $this->pending->status);
    }

    public function test_ai_grading_rejects_invalid_suggestions_and_other_instructors_work(): void
    {
        Sanctum::actingAs($this->teacher);

        $this->fakeGemini(['suggested_grade' => 999, 'feedback' => 'Perfect!']);
        $this->postJson("/api/instructor/submissions/{$this->pending->id}/ai-grade")->assertStatus(503);
        $this->assertNull($this->pending->fresh()->ai_suggested_grade);

        Sanctum::actingAs($this->otherTeacher);
        $this->postJson("/api/instructor/submissions/{$this->pending->id}/ai-grade")->assertNotFound();
    }
}
