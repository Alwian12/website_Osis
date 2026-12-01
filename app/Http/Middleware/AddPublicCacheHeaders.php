<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AddPublicCacheHeaders
{
    /**
     * Pure read-only public paths (no CSRF forms) safe for short browser/edge caching
     * when visited by unauthenticated guests. Greatly reduces CPU load on 2-core servers.
     */
    private const CACHEABLE_PATHS = [
        '/',
        'profil',
        'struktur',
        'program-kerja',
        'kalender',
        'ekstrakurikuler',
        'berita',
        'berita/*',
        'pengumuman',
        'pengumuman/*',
        'dokumentasi',
        'dokumen',
        'kontak',
        'kegiatan',
        'periode-pendaftaran',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        if (
            $request->isMethod('GET')
            && ! $request->user()
            && ! $request->header('X-Inertia')
            && $response->getStatusCode() === 200
            && $request->is(self::CACHEABLE_PATHS)
        ) {
            // Private short browser cache (safe with session/CSRF cookies, avoids repeat server hits)
            $response->headers->set('Cache-Control', 'private, max-age=45, stale-while-revalidate=120');
        }

        return $response;
    }
}

