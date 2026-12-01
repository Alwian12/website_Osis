<?php

use App\Http\Middleware\AddPublicCacheHeaders;
use App\Http\Middleware\AddSecurityHeaders;
use App\Http\Middleware\EnsureAdminActive;
use App\Http\Middleware\EnsurePermission;
use App\Http\Middleware\EnsurePortalRole;
use App\Http\Middleware\EnsureSekretarisRole;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $trustedProxies = trim((string) env('TRUSTED_PROXIES', '127.0.0.1'));
        if ($trustedProxies !== '') {
            $middleware->trustProxies(
                at: $trustedProxies === '*' ? '*' : array_values(array_filter(array_map('trim', explode(',', $trustedProxies))))
            );
        }
        $middleware->web(append: [
            HandleInertiaRequests::class,
            AddPublicCacheHeaders::class,
            AddSecurityHeaders::class,
        ]);

        $middleware->alias([
            'sekretaris' => EnsureSekretarisRole::class,
            'active.admin' => EnsureAdminActive::class,
            'perm' => EnsurePermission::class,
            'portal' => EnsurePortalRole::class,
        ]);

        $middleware->redirectGuestsTo(fn () => route('admin.login'));
        $middleware->redirectUsersTo(function (Request $request) {
            $user = $request->user();
            if ($user instanceof \App\Models\Admin) {
                return '/'.$user->portalPrefix().'/dashboard';
            }

            return route('admin.dashboard');
        });
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->respond(function (Response $response, \Throwable $exception, Request $request) {
            if (! app()->environment(['local', 'testing']) && in_array($response->getStatusCode(), [500, 503, 404, 403, 429], true)) {
                return Inertia::render('ErrorPage', ['status' => $response->getStatusCode()])
                    ->toResponse($request)
                    ->setStatusCode($response->getStatusCode());
            }

            if ($response->getStatusCode() === 404 && ! $request->expectsJson()) {
                return Inertia::render('ErrorPage', ['status' => 404])
                    ->toResponse($request)
                    ->setStatusCode(404);
            }

            return $response;
        });
    })->create();
