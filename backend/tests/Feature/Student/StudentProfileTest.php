<?php

namespace Tests\Feature\Student;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StudentProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_update_profile_and_replace_an_uploaded_avatar(): void
    {
        Storage::fake('public');
        $student = User::factory()->create();
        $fields = [
            'name' => 'Sarah Mitchell',
            'email' => 'sarah@example.test',
            'bio' => 'Teaching client communication.',
        ];
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1sAAAAASUVORK5CYII=');

        $response = $this->actingAs($student)->post('/api/student/profile', $fields + [
            '_method' => 'PUT',
            'avatar_file' => UploadedFile::fake()->createWithContent('avatar.png', $png),
        ], ['Accept' => 'application/json']);
        $response->assertOk()->assertJsonPath('data.bio', 'Teaching client communication.');
        $avatar = $response->json('data.avatar');
        $path = substr($avatar, strlen('/storage/'));
        Storage::disk('public')->assertExists($path);
        $this->assertDatabaseHas('users', ['id' => $student->id, 'avatar' => $avatar] + $fields);

        $this->putJson('/api/student/profile', $fields + ['avatar' => 'preset:2'])
            ->assertOk()->assertJsonPath('data.avatar', 'preset:2');
        Storage::disk('public')->assertMissing($path);
    }

    public function test_student_must_supply_current_password_before_changing_it(): void
    {
        $student = User::factory()->create();
        $fields = ['password' => 'NewPassword123', 'password_confirmation' => 'NewPassword123'];

        $this->actingAs($student)->putJson('/api/student/profile/password', $fields + [
            'current_password' => 'wrong-password',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->putJson('/api/student/profile/password', $fields + [
            'current_password' => 'password',
        ])->assertOk();
        $this->assertTrue(Hash::check('NewPassword123', $student->fresh()->password));
    }

    public function test_instructor_cannot_update_student_profile(): void
    {
        $this->actingAs(User::factory()->teacher()->create())
            ->putJson('/api/student/profile', [])
            ->assertForbidden();
    }
}
