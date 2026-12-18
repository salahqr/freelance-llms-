<?php

namespace App\Http\Controllers\Instructor;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use RuntimeException;
use Throwable;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'specialization' => ['required', 'string', 'max:150'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'avatar' => ['sometimes', 'string', 'regex:/^preset:[1-8]$/', 'prohibits:avatar_file'],
            'avatar_file' => ['sometimes', 'required', 'file', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
        ]);

        $oldAvatar = $user->avatar;
        $user->fill(Arr::only($data, ['name', 'email', 'specialization', 'bio']));
        $path = null;
        if ($request->hasFile('avatar_file')) {
            $path = $request->file('avatar_file')->store('avatars/'.$user->id, 'public');
            if ($path === false) {
                throw new RuntimeException('Could not store the avatar.');
            }
            $user->avatar = '/storage/'.$path;
        } elseif (isset($data['avatar'])) {
            $user->avatar = $data['avatar'];
        }

        try {
            $user->save();
        } catch (Throwable $exception) {
            if ($path !== null) {
                Storage::disk('public')->delete($path);
            }
            throw $exception;
        }

        if ($oldAvatar !== $user->avatar && str_starts_with($oldAvatar ?? '', '/storage/avatars/'.$user->id.'/')) {
            Storage::disk('public')->delete(substr($oldAvatar, strlen('/storage/')));
        }

        return response()->json(['data' => new UserResource($user)]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string', 'current_password:web'],
            'password' => ['required', 'string', 'confirmed', 'different:current_password', Password::min(8)->mixedCase()->numbers()],
        ]);

        $user = $request->user();
        $user->password = $data['password'];
        $user->save();

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        return response()->json(['message' => 'Password changed.']);
    }
}
