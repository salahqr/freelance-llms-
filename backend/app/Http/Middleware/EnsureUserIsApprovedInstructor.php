<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;


class EnsureUserIsApprovedInstructor
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || $user->role !== 'teacher') {
            abort(403, 'This action is restricted to instructors.');
        }

        if ($user->approval_status !== 'approved') {
            abort(403, 'Your instructor application has not been approved yet.');
        }

        return $next($request);
    }
}
