<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\BullyingReport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BullyingPublicController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('public/BullyingReport', [
            'categories' => BullyingReport::CATEGORIES,
            'urgencies' => BullyingReport::URGENCIES,
            'statuses' => BullyingReport::STATUSES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        if ($request->filled('website_url')) {
            return back()->with('success', 'Laporan pengaduan telah diterima.');
        }

        $validated = $request->validate([
            'reporter_role' => ['required', Rule::in(['korban', 'saksi'])],
            'reporter_name' => ['nullable', 'string', 'max:120'],
            'reporter_class' => ['nullable', 'string', 'max:60'],
            'reporter_contact' => ['nullable', 'string', 'max:80'],
            'category' => ['required', 'string', Rule::in(BullyingReport::CATEGORIES)],
            'reported_person' => ['nullable', 'string', 'max:150'],
            'incident_location' => ['nullable', 'string', 'max:150'],
            'incident_date' => ['nullable', 'date', 'before_or_equal:today'],
            'urgency' => ['required', Rule::in(array_keys(BullyingReport::URGENCIES))],
            'chronology' => ['required', 'string', 'min:20', 'max:5000'],
            'evidence' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:10240'],
        ]);

        $evidencePath = null;
        $evidenceName = null;
        if ($request->hasFile('evidence')) {
            $file = $request->file('evidence');
            // Always store sensitive evidence in PRIVATE local storage (never public)
            $evidencePath = $file->store('bullying_evidence', 'local');
            $evidenceName = preg_replace('/[^a-zA-Z0-9._-]/', '_', $file->getClientOriginalName());
        }

        $ticketCode = 'BLY-'.now()->format('Y').'-'.strtoupper(Str::random(5));
        $plainPin = (string) random_int(100000, 999999);

        BullyingReport::create([
            'ticket_code' => $ticketCode,
            'tracking_pin_hash' => Hash::make($plainPin),
            'reporter_role' => $validated['reporter_role'],
            'reporter_name' => ! empty($validated['reporter_name']) ? trim($validated['reporter_name']) : null,
            'reporter_class' => ! empty($validated['reporter_class']) ? trim($validated['reporter_class']) : null,
            'reporter_contact' => ! empty($validated['reporter_contact']) ? trim($validated['reporter_contact']) : null,
            'category' => $validated['category'],
            'reported_person' => ! empty($validated['reported_person']) ? trim($validated['reported_person']) : null,
            'incident_location' => ! empty($validated['incident_location']) ? trim($validated['incident_location']) : null,
            'incident_date' => $validated['incident_date'] ?? null,
            'urgency' => $validated['urgency'],
            'chronology' => trim($validated['chronology']),
            'evidence_path' => $evidencePath,
            'evidence_name' => $evidenceName,
            'status' => 'new',
            'ip_hash' => hash('sha256', (string) $request->ip().config('app.key')),
        ]);

        \Illuminate\Support\Facades\Cache::forget('osis_badges_global_v1');

        return back()
            ->with('success', 'Laporan pengaduan bullying berhasil dikirim secara privat ke Guru BK & Pembina OSIS.')
            ->with('bullying_ticket', [
                'ticket_code' => $ticketCode,
                'pin' => $plainPin,
            ]);
    }

    public function track(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ticket_code' => ['required', 'string', 'max:32'],
            'pin' => ['required', 'string', 'size:6'],
        ]);

        $ticketCode = strtoupper(trim($validated['ticket_code']));
        $ticketKey = 'bullying-track:'.hash('sha256', $ticketCode);

        if (\Illuminate\Support\Facades\RateLimiter::tooManyAttempts($ticketKey, 8)) {
            $seconds = \Illuminate\Support\Facades\RateLimiter::availableIn($ticketKey);

            return back()->withErrors([
                'ticket_code' => "Terlalu banyak percobaan PIN untuk kode tiket ini. Coba lagi dalam {$seconds} detik.",
            ]);
        }

        $report = BullyingReport::where('ticket_code', $ticketCode)->first();

        if (! $report || ! Hash::check(trim($validated['pin']), $report->tracking_pin_hash)) {
            \Illuminate\Support\Facades\RateLimiter::hit($ticketKey, 900);

            return back()->withErrors([
                'ticket_code' => 'Kode tiket atau PIN tidak cocok. Periksa kembali kode yang Anda simpan.',
            ]);
        }

        \Illuminate\Support\Facades\RateLimiter::clear($ticketKey);

        return back()->with('bullying_track', [
            'ticket_code' => $report->ticket_code,
            'category' => $report->category,
            'urgency' => $report->urgency,
            'urgency_label' => BullyingReport::URGENCIES[$report->urgency] ?? $report->urgency,
            'status' => $report->status,
            'status_label' => BullyingReport::STATUSES[$report->status] ?? $report->status,
            'bk_response' => $report->bk_response,
            'created_at' => $report->created_at?->toIso8601String(),
            'updated_at' => $report->updated_at?->toIso8601String(),
        ]);
    }
}

