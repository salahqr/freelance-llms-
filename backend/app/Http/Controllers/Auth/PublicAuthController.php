<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class PublicAuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', PasswordRule::min(8)],
            'role' => ['required', 'in:student,teacher'],
            'specialization' => ['required_if:role,teacher', 'nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
        ]);

        $user = new User();
        $user->name = trim($validated['name']);
        $user->email = strtolower(trim($validated['email']));
        $user->password = Hash::make($validated['password']);
        $user->role = $validated['role'];
        $user->specialization = $validated['role'] === 'teacher' ? ($validated['specialization'] ?? null) : null;
        $user->bio = $validated['role'] === 'teacher' ? ($validated['bio'] ?? null) : null;
        $user->approval_status = $validated['role'] === 'teacher' ? 'pending' : null;
        $user->is_active = true;
        $user->save();

        Auth::guard('web')->login($user);

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json([
            'message' => $user->role === 'teacher'
                ? 'Account created. Your instructor application is pending admin approval.'
                : 'Account created successfully.',
            'data' => [
                'user' => new UserResource($user),
            ],
        ], 201);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);

        $frontendUrl = rtrim((string) config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:5173')), '/');

        ResetPassword::createUrlUsing(function ($notifiable, string $token) use ($frontendUrl) {
            return $frontendUrl . '/reset-password?token=' . urlencode($token)
                . '&email=' . urlencode($notifiable->getEmailForPasswordReset());
        });

        $status = Password::sendResetLink(['email' => strtolower(trim($validated['email']))]);

        if ($status === Password::RESET_THROTTLED) {
            return response()->json([
                'message' => 'Please wait before requesting another password reset link.',
            ], 429);
        }

        return response()->json([
            'message' => 'If an account matches that email, a password reset link has been sent.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'confirmed', PasswordRule::min(8)],
        ]);

        $status = Password::reset(
            [
                'token' => $validated['token'],
                'email' => strtolower(trim($validated['email'])),
                'password' => $validated['password'],
                'password_confirmation' => $request->input('password_confirmation'),
            ],
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json([
            'message' => 'Your password has been reset successfully. You can now sign in.',
        ]);
    }
}