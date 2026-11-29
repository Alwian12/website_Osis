<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403, 'Akses tidak diizinkan.');
        }

        if ($user->isSuperAdmin() || $user->can($permission)) {
            return $next($request);
        }

        abort(403, 'Anda tidak memiliki izin untuk mengakses atau mengubah fitur ini.');
    }
}

