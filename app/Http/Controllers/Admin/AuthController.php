<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function showLogin(): Response
    {
        return Inertia::render('admin/Login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'remember' => ['boolean'],
        ]);

        $identifier = trim((string) preg_replace('/\s+/', ' ', $credentials['email']));
        $identifierKey = Str::transliterate(Str::lower($identifier));
        $throttleKey = $identifierKey.'|'.$request->ip();
        $emailOnlyThrottleKey = 'login-email:'.$identifierKey;

        if (RateLimiter::tooManyAttempts($throttleKey, 5) || RateLimiter::tooManyAttempts($emailOnlyThrottleKey, 10)) {
            $seconds = max(
                RateLimiter::availableIn($throttleKey),
                RateLimiter::availableIn($emailOnlyThrottleKey)
            );
            throw ValidationException::withMessages([
                'email' => "Terlalu banyak percobaan login. Silakan coba lagi dalam {$seconds} detik.",
            ]);
        }

        if (str_contains($identifier, '@')) {
            $candidate = Admin::whereRaw('LOWER(email) = ?', [Str::lower($identifier)])->first();
        } else {
            $needle = Str::lower($identifier);
            $matches = Admin::whereRaw('LOWER(TRIM(name)) = ?', [$needle])->get();

            // Fallback: allow teachers/officers to log in without typing academic title after comma (e.g. "Syarifah Mahani")
            if ($matches->isEmpty()) {
                $matches = Admin::where('name', 'like', $needle.'%')
                    ->get()
                    ->filter(function (Admin $item) use ($needle) {
                        $baseName = Str::lower(trim(explode(',', $item->name)[0]));

                        return $baseName === $needle;
                    })->values();
            }

            if ($matches->count() > 1) {
                RateLimiter::hit($throttleKey, 60);
                RateLimiter::hit($emailOnlyThrottleKey, 300);
                throw ValidationException::withMessages([
                    'email' => 'Ditemukan lebih dari satu akun dengan nama tersebut. Silakan tulis nama lengkap beserta gelar.',
                ]);
            }
            $candidate = $matches->first();
        }

        if (! $candidate || ! $candidate->is_active) {
            RateLimiter::hit($throttleKey, 60);
            RateLimiter::hit($emailOnlyThrottleKey, 300);
            throw ValidationException::withMessages([
                'email' => 'Nama/email atau password tidak sesuai, atau akun sedang nonaktif.',
            ]);
        }

        if (! Auth::attempt(['email' => $candidate->email, 'password' => $credentials['password'], 'is_active' => true], (bool) ($credentials['remember'] ?? false))) {
            RateLimiter::hit($throttleKey, 60);
            RateLimiter::hit($emailOnlyThrottleKey, 300);

            throw ValidationException::withMessages([
                'email' => 'Nama/email atau password tidak sesuai, atau akun sedang nonaktif.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        RateLimiter::clear($emailOnlyThrottleKey);
        $request->session()->regenerate();

        /** @var Admin $admin */
        $admin = Auth::user();
        $admin->update(['last_login_at' => Carbon::now()]);

        ActivityLogger::log('auth.login', 'Pengurus masuk ke dashboard: '.$admin->name, $admin);

        return redirect('/'.$admin->portalPrefix().'/dashboard')->with('success', 'Selamat datang kembali, '.$admin->name);
    }

    public function logout(Request $request): RedirectResponse
    {
        $admin = Auth::user();
        if ($admin) {
            ActivityLogger::log('auth.logout', 'Pengurus keluar dari sistem: '.$admin->name, $admin, null, null, $admin->id);
        }

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login')->with('success', 'Anda telah keluar dari sistem.');
    }
}
