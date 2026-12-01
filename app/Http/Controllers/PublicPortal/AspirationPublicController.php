<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Aspiration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AspirationPublicController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('public/Aspirations', [
            'categories' => Aspiration::CATEGORIES,
            'stats' => [
                'total' => Aspiration::count(),
                'in_progress' => Aspiration::whereIn('status', ['under_review', 'in_progress'])->count(),
                'resolved' => Aspiration::where('status', 'resolved')->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // Honeypot anti-spam trap (silent accept without storing)
        if ($request->filled('website_url')) {
            return back()->with('success', 'Aspirasi Anda telah diterima.');
        }

        $validated = $request->validate([
            'sender_name' => ['nullable', 'string', 'max:120'],
            'sender_class' => ['nullable', 'string', 'max:60'],
            'category' => ['required', 'string', Rule::in(Aspiration::CATEGORIES)],
            'subject' => ['required', 'string', 'min:5', 'max:180'],
            'message' => ['required', 'string', 'min:15', 'max:4000'],
        ]);

        $code = 'ASP-'.now()->format('Y').'-'.strtoupper(Str::random(5));

        Aspiration::create([
            'reference_code' => $code,
            'sender_name' => ! empty($validated['sender_name']) ? trim($validated['sender_name']) : null,
            'sender_class' => ! empty($validated['sender_class']) ? trim($validated['sender_class']) : null,
            'category' => $validated['category'],
            'subject' => trim($validated['subject']),
            'message' => trim($validated['message']),
            'status' => 'new',
            'ip_hash' => hash('sha256', (string) $request->ip().config('app.key')),
        ]);

        \Illuminate\Support\Facades\Cache::forget('osis_badges_global_v1');

        return back()->with('success', "Aspirasi berhasil dikirim dengan kode referensi {$code}. Terima kasih atas partisipasi Anda!");
    }
}

