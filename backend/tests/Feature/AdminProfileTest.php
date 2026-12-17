<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
    }

    public function test_admin_can_update_name_and_email(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->putJson('/api/admin/profile', ['name' => 'Shatha Admin', 'email' => 'new@x.test'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Shatha Admin')
            ->assertJsonPath('data.email', 'new@x.test');

        $this->assertDatabaseHas('users', ['id' => $admin->id, 'email' => 'new@x.test']);
    }

    public function test_profile_validation(): void
    {
        User::factory()->create(['email' => 'taken@x.test']);
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->putJson('/api/admin/profile', ['name' => '', 'email' => 'taken@x.test'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email']);
    }

    public function test_profile_cannot_change_role(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->putJson('/api/admin/profile', ['name' => 'X Y', 'email' => $admin->email, 'role' => 'student'])
            ->assertOk();

        $this->assertSame('admin', $admin->fresh()->role);
    }

    public function test_admin_can_change_password(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->putJson('/api/admin/profile/password', [
                'current_password' => 'password',
                'password' => 'NewSecret123',
                'password_confirmation' => 'NewSecret123',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('NewSecret123', $admin->fresh()->password));
    }

    public function test_password_change_validation(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->putJson('/api/admin/profile/password', [
                'current_password' => 'wrong',
                'password' => 'weak',
                'password_confirmation' => 'other',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['current_password', 'password']);

        $this->assertTrue(Hash::check('password', $admin->fresh()->password));
    }

    public function test_non_admins_cannot_use_profile_endpoints(): void
    {
        $this->putJson('/api/admin/profile', [])->assertUnauthorized();

        $this->actingAs(User::factory()->create())
            ->putJson('/api/admin/profile', ['name' => 'Hacker', 'email' => 'h@x.test'])
            ->assertForbidden();
    }
}
