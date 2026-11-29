<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePortalRole
{
    public function handle(Request $request, Closure $next, string $portal): Response
    {
        /** @var Admin|null $admin */
        $admin = $request->user();

        if (! $admin) {
            return redirect()->route('login');
        }

        if ($admin->isSuperAdmin()) {
            return $next($request);
        }

        $allowedRoles = Admin::PORTAL_ROLES[$portal] ?? [];

        if (! in_array($admin->role, $allowedRoles, true)) {
            abort(403, 'Anda tidak memiliki izin mengakses ruang portal ini.');
        }

        return $next($request);
    }
}

