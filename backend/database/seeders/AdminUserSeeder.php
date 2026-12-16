<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL');
        $password = env('ADMIN_PASSWORD');

        if (! $email || ! $password) {
            $this->command?->warn('ADMIN_EMAIL / ADMIN_PASSWORD are not set in .env — admin user skipped.');

            return;
        }

        if (strlen($password) < 8) {
            $this->command?->error('ADMIN_PASSWORD must be at least 8 characters — admin user skipped.');

            return;
        }

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => env('ADMIN_NAME', 'LanceHub Admin'),
                'password' => $password,
                'role' => 'admin',
                'approval_status' => null,
                'is_active' => true,
            ],
        );

        $this->command?->info("Admin user ready: {$email}");
    }
}
