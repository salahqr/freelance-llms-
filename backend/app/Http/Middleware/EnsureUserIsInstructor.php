<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsInstructor
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->role !== 'teacher') {
            return response()->json([
                'message' => 'Forbidden. Instructor access required.',
            ], 403);
        }

        if ($user->approval_status !== 'approved') {
            return response()->json([
                'message' => 'Your instructor account is not approved.',
            ], 403);
        }

        return $next($request);
    }
}