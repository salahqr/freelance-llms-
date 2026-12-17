<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class AdminAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost:5173');
    }

    public function test_admin_can_log_in_and_fetch_me(): void
    {
        $admin = User::factory()->admin()->create(['email' => 'admin@x.test']);

        $this->postJson('/api/auth/login', ['email' => 'admin@x.test', 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonMissingPath('data.user.password');

        $this->assertAuthenticatedAs($admin, 'web');
        $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.email', 'admin@x.test');
    }

    public function test_wrong_password_returns_validation_error(): void
    {
        User::factory()->admin()->create(['email' => 'admin@x.test']);

        $this->postJson('/api/auth/login', ['email' => 'admin@x.test', 'password' => 'nope'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
        $this->assertGuest('web');
    }

    public function test_inactive_user_cannot_log_in(): void
    {
        User::factory()->admin()->inactive()->create(['email' => 'off@x.test']);

        $this->postJson('/api/auth/login', ['email' => 'off@x.test', 'password' => 'password'])->assertForbidden();
        $this->assertGuest('web');
    }

    public function test_logout_ends_the_session(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $this->postJson('/api/auth/logout')->assertOk();
        $this->assertGuest('web');
    }

    public function test_me_requires_login(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_admin_middleware_allows_only_active_admins(): void
    {
        Route::middleware(['api', 'auth:sanctum', 'admin'])->get('/api/admin/__ping', fn () => ['data' => 'ok']);

        $this->getJson('/api/admin/__ping')->assertUnauthorized();
        $this->actingAs(User::factory()->create())->getJson('/api/admin/__ping')->assertForbidden();
        $this->actingAs(User::factory()->teacher()->create())->getJson('/api/admin/__ping')->assertForbidden();
        $this->actingAs(User::factory()->admin()->inactive()->create())->getJson('/api/admin/__ping')->assertForbidden();
        $this->actingAs(User::factory()->admin()->create())->getJson('/api/admin/__ping')->assertOk();
    }
}
