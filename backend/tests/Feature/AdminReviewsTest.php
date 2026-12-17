<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminReviewsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $teacher;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
        $this->admin = User::factory()->admin()->create();
        $this->teacher = User::factory()->teacher()->create(['name' => 'Rana Teacher']);
    }

    private function course(string $title = 'Laravel APIs'): int
    {
        return DB::table('courses')->insertGetId([
            'teacher_id' => $this->teacher->id,
            'title' => $title,
            'level' => 'beginner',
            'price' => 20,
            'is_published' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function student(?string $name = null): User
    {
        return User::factory()->create($name ? ['name' => $name] : []);
    }

    private function courseReview(int $courseId, int $rating, ?string $comment = 'Great course', string $createdAt = '2026-06-10 10:00:00', ?User $student = null): int
    {
        return DB::table('course_reviews')->insertGetId([
            'student_id' => ($student ?? $this->student())->id,
            'course_id' => $courseId,
            'rating' => $rating,
            'comment' => $comment,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
    }

    private function instructorReview(int $rating, ?string $comment = 'Clear explanations', string $createdAt = '2026-06-10 10:00:00', ?User $student = null, ?User $teacher = null): int
    {
        return DB::table('instructor_reviews')->insertGetId([
            'student_id' => ($student ?? $this->student())->id,
            'teacher_id' => ($teacher ?? $this->teacher)->id,
            'rating' => $rating,
            'comment' => $comment,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
    }

    private function list(string $type, array $query = [])
    {
        return $this->actingAs($this->admin)->getJson("/api/admin/reviews/{$type}?".http_build_query($query));
    }

    public function test_guests_students_teachers_and_inactive_admins_are_blocked(): void
    {
        $this->getJson('/api/admin/reviews/courses')->assertUnauthorized();

        $this->actingAs($this->student())->getJson('/api/admin/reviews/courses')->assertForbidden();
        $this->actingAs($this->teacher)->deleteJson('/api/admin/reviews/courses/1')->assertForbidden();
        $this->actingAs(User::factory()->admin()->inactive()->create())->getJson('/api/admin/reviews/instructors')->assertForbidden();
    }

    public function test_unknown_review_type_returns_not_found(): void
    {
        $this->actingAs($this->admin)->getJson('/api/admin/reviews/lessons')->assertNotFound();
    }

    public function test_empty_reviews(): void
    {
        $this->list('courses')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.reviews', [])
            ->assertJsonPath('data.statistics.total_reviews', 0)
            ->assertJsonPath('data.statistics.average_rating', null)
            ->assertJsonPath('data.distribution.total', 0)
            ->assertJsonPath('data.distribution.average', null)
            ->assertJsonPath('data.meta.total', 0);
    }

    public function test_lists_course_reviews_with_student_and_course(): void
    {
        $student = $this->student('Lina Haddad');
        $this->courseReview($this->course('Modern React'), 5, 'Loved it', student: $student);

        $this->list('courses')
            ->assertOk()
            ->assertJsonCount(1, 'data.reviews')
            ->assertJsonPath('data.reviews.0.type', 'courses')
            ->assertJsonPath('data.reviews.0.rating', 5)
            ->assertJsonPath('data.reviews.0.comment', 'Loved it')
            ->assertJsonPath('data.reviews.0.student.name', 'Lina Haddad')
            ->assertJsonPath('data.reviews.0.course.title', 'Modern React')
            ->assertJsonPath('data.reviews.0.instructor', null)
            ->assertJsonMissingPath('data.reviews.0.student.email');
    }

    public function test_lists_instructor_reviews_with_student_and_instructor(): void
    {
        $this->instructorReview(4, 'Helpful', student: $this->student('Omar Saleh'));

        $this->list('instructors')
            ->assertOk()
            ->assertJsonCount(1, 'data.reviews')
            ->assertJsonPath('data.reviews.0.type', 'instructors')
            ->assertJsonPath('data.reviews.0.student.name', 'Omar Saleh')
            ->assertJsonPath('data.reviews.0.instructor.name', 'Rana Teacher')
            ->assertJsonPath('data.reviews.0.course', null);
    }

    public function test_global_statistics_and_average_rating(): void
    {
        $course = $this->course();
        $this->courseReview($course, 5);
        $this->courseReview($course, 4);
        $this->courseReview($course, 3);
        $this->instructorReview(2);

        $this->list('instructors', ['rating' => 2])
            ->assertOk()
            ->assertJsonPath('data.statistics.total_reviews', 4)
            ->assertJsonPath('data.statistics.course_reviews', 3)
            ->assertJsonPath('data.statistics.instructor_reviews', 1)
            ->assertJsonPath('data.statistics.average_rating', 3.5);
    }

    public function test_rating_distribution_follows_the_tab_and_filters(): void
    {
        $course = $this->course();
        foreach ([5, 5, 5, 4, 1] as $rating) {
            $this->courseReview($course, $rating);
        }
        $this->instructorReview(3);

        $distribution = $this->list('courses')->assertOk()->json('data.distribution');

        $this->assertSame(5, $distribution['total']);
        $this->assertEquals(4, $distribution['average']);
        $this->assertSame([5, 4, 3, 2, 1], array_column($distribution['ratings'], 'rating'));
        $this->assertSame([3, 1, 0, 0, 1], array_column($distribution['ratings'], 'count'));
        $this->assertEquals(60, $distribution['ratings'][0]['percentage']);

        $filtered = $this->list('courses', ['rating' => 5])->json('data.distribution');
        $this->assertSame(3, $filtered['total']);
        $this->assertEquals(5, $filtered['average']);
    }

    public function test_search_by_student_course_and_comment(): void
    {
        $react = $this->course('Modern React');
        $laravel = $this->course('Laravel APIs');
        $this->courseReview($react, 5, 'Nice hooks section', student: $this->student('Sara Amin'));
        $this->courseReview($laravel, 4, 'Good pace', student: $this->student('Yazan Khalil'));
        $this->courseReview($laravel, 3, 'Needs 100% more examples', student: $this->student('Dana Nasser'));

        $names = fn ($search) => array_column(array_column($this->list('courses', ['search' => $search])->assertOk()->json('data.reviews'), 'student'), 'name');

        $this->assertSame(['Sara Amin'], $names('sara'));
        $this->assertEqualsCanonicalizing(['Yazan Khalil', 'Dana Nasser'], $names('Laravel'));
        $this->assertSame(['Sara Amin'], $names('hooks'));
        $this->assertSame(['Dana Nasser'], $names('100%'));
        $this->assertSame([], $names('nothing-matches'));
    }

    public function test_search_by_instructor_name(): void
    {
        $other = User::factory()->teacher()->create(['name' => 'Hadi Masri']);
        $this->instructorReview(5);
        $this->instructorReview(4, teacher: $other);

        $this->list('instructors', ['search' => 'hadi'])
            ->assertOk()
            ->assertJsonCount(1, 'data.reviews')
            ->assertJsonPath('data.reviews.0.instructor.name', 'Hadi Masri');
    }

    public function test_rating_and_date_filters_and_sorting(): void
    {
        $course = $this->course();
        $this->courseReview($course, 5, 'old', '2026-01-05 09:00:00');
        $this->courseReview($course, 2, 'mid', '2026-03-15 09:00:00');
        $this->courseReview($course, 5, 'new', '2026-06-20 23:30:00');

        $this->list('courses', ['rating' => 5])->assertJsonCount(2, 'data.reviews');

        $inRange = $this->list('courses', ['start_date' => '2026-03-01', 'end_date' => '2026-06-20'])->json('data.reviews');
        $this->assertSame(['new', 'mid'], array_column($inRange, 'comment'));

        $this->assertSame(['old', 'mid', 'new'], array_column($this->list('courses', ['sort_by' => 'oldest'])->json('data.reviews'), 'comment'));
        $this->assertSame('mid', $this->list('courses', ['sort_by' => 'lowest'])->json('data.reviews.0.comment'));
        $this->assertSame('new', $this->list('courses', ['sort_by' => 'highest'])->json('data.reviews.0.comment'));
    }

    public function test_pagination(): void
    {
        $course = $this->course();
        foreach (range(1, 12) as $i) {
            $this->courseReview($course, 4, "Review {$i}", sprintf('2026-06-%02d 10:00:00', $i));
        }

        $this->list('courses')
            ->assertJsonCount(10, 'data.reviews')
            ->assertJsonPath('data.meta.total', 12)
            ->assertJsonPath('data.meta.last_page', 2)
            ->assertJsonPath('data.meta.per_page', 10);

        $this->list('courses', ['page' => 2])
            ->assertJsonCount(2, 'data.reviews')
            ->assertJsonPath('data.meta.from', 11)
            ->assertJsonPath('data.reviews.1.comment', 'Review 1');

        $this->list('courses', ['per_page' => 5])->assertJsonCount(5, 'data.reviews');
    }

    public function test_invalid_filters_are_rejected(): void
    {
        $this->list('courses', ['rating' => 6])->assertStatus(422)->assertJsonValidationErrors('rating');
        $this->list('courses', ['rating' => 'abc'])->assertStatus(422)->assertJsonValidationErrors('rating');
        $this->list('courses', ['start_date' => '2026-06-10', 'end_date' => '2026-06-01'])->assertStatus(422)->assertJsonValidationErrors('end_date');
        $this->list('courses', ['start_date' => '10-06-2026'])->assertStatus(422)->assertJsonValidationErrors('start_date');
        $this->list('courses', ['sort_by' => 'name'])->assertStatus(422)->assertJsonValidationErrors('sort_by');
        $this->list('courses', ['per_page' => 500])->assertStatus(422)->assertJsonValidationErrors('per_page');
        $this->list('courses', ['page' => 0])->assertStatus(422)->assertJsonValidationErrors('page');
    }

    public function test_review_details_and_missing_comment(): void
    {
        $id = $this->courseReview($this->course('Docker Basics'), 3, null, student: $this->student('Maya Zoubi'));

        $this->actingAs($this->admin)->getJson("/api/admin/reviews/courses/{$id}")
            ->assertOk()
            ->assertJsonPath('data.id', $id)
            ->assertJsonPath('data.comment', null)
            ->assertJsonPath('data.rating', 3)
            ->assertJsonPath('data.student.name', 'Maya Zoubi')
            ->assertJsonPath('data.course.title', 'Docker Basics');
    }

    public function test_nonexistent_review_returns_not_found(): void
    {
        $this->actingAs($this->admin)->getJson('/api/admin/reviews/courses/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Review not found.');

        $this->actingAs($this->admin)->deleteJson('/api/admin/reviews/instructors/999')->assertNotFound();
    }

    public function test_deleting_a_review_keeps_related_records(): void
    {
        $student = $this->student();
        $course = $this->course();
        $id = $this->courseReview($course, 1, 'Spam', student: $student);

        $this->actingAs($this->admin)->deleteJson("/api/admin/reviews/courses/{$id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('course_reviews', ['id' => $id]);
        $this->assertDatabaseHas('users', ['id' => $student->id]);
        $this->assertDatabaseHas('users', ['id' => $this->teacher->id]);
        $this->assertDatabaseHas('courses', ['id' => $course]);
    }

    public function test_deleting_a_course_review_leaves_instructor_review_with_same_id(): void
    {
        $id = 777;
        $course = $this->course();
        DB::table('course_reviews')->insert(['id' => $id, 'student_id' => $this->student()->id, 'course_id' => $course, 'rating' => 2, 'comment' => 'Course review', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('instructor_reviews')->insert(['id' => $id, 'student_id' => $this->student()->id, 'teacher_id' => $this->teacher->id, 'rating' => 5, 'comment' => 'Instructor review', 'created_at' => now(), 'updated_at' => now()]);

        $this->actingAs($this->admin)->deleteJson("/api/admin/reviews/courses/{$id}")->assertOk();

        $this->assertDatabaseMissing('course_reviews', ['id' => $id]);
        $this->assertDatabaseHas('instructor_reviews', ['id' => $id, 'rating' => 5, 'comment' => 'Instructor review']);
    }
}
