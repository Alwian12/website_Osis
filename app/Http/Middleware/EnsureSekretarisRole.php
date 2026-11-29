<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSekretarisRole
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! $request->user()->isSekretaris()) {
            abort(403, 'Akses khusus Sekretaris OSIS. Akun Ketua OSIS berada dalam mode pengawasan (read-only).');
        }

        return $next($request);
    }
}

