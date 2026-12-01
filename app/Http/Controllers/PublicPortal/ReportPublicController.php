<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\RegistrationReport;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ReportPublicController extends Controller
{
    public function create(Request $request): Response
    {
        $trackedReport = null;
        $trackQuery = trim($request->string('nomor')->toString());

        if ($trackQuery !== '') {
            $lookupKey = 'public-report-track:'.$request->ip();
            if (RateLimiter::tooManyAttempts($lookupKey, 20)) {
                $trackedReport = ['not_found' => true, 'query' => $trackQuery, 'throttled' => true];
            } else {
                RateLimiter::hit($lookupKey, 300);

                $report = RegistrationReport::with([
                    'competition:id,name',
                    'updates' => fn ($q) => $q->latest()->select(['id', 'report_id', 'note', 'status', 'created_at']),
                ])
                    ->where('report_number', $trackQuery)
                    ->first([
                        'id',
                        'report_number',
                        'competition_id',
                        'participant_reference',
                        'report_type',
                        'status',
                        'created_at',
                        'updated_at',
                    ]);

                // Never expose reporter's contact_info or internal admin identities
                $trackedReport = $report ?: ['not_found' => true, 'query' => $trackQuery];
            }
        }

        return Inertia::render('public/ReportForm', [
            'competitions' => Competition::published()
                ->whereHas('event', fn ($q) => $q->visiblePublicly())
                ->orderBy('name')
                ->get(['id', 'name']),
            'trackedReport' => $trackedReport,
            'trackQuery' => $trackQuery,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $key = 'public-report:'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);
            throw ValidationException::withMessages([
                'description' => "Terlalu banyak laporan dikirim dalam waktu singkat. Coba lagi dalam {$seconds} detik.",
            ]);
        }

        $validated = $request->validate([
            'reporter_name' => ['required', 'string', 'max:255'],
            'reporter_class' => ['required', 'string', 'max:50'],
            'competition_id' => ['nullable', 'exists:competitions,id'],
            'participant_reference' => ['required', 'string', 'max:255'],
            'report_type' => ['required', 'in:name_missing,wrong_name,wrong_class,wrong_competition,registration_missing,wrong_info,other'],
            'description' => ['required', 'string', 'min:10', 'max:2000'],
            'contact_info' => ['nullable', 'string', 'max:150'],
        ]);

        RateLimiter::hit($key, 600);

        $reportNumber = \Illuminate\Support\Facades\DB::transaction(function () use ($validated) {
            $dateStr = Carbon::now()->format('Ymd');
            $tempNumber = 'RPT-TMP-'.\Illuminate\Support\Str::upper(\Illuminate\Support\Str::random(10));

            $report = RegistrationReport::create([
                ...$validated,
                'report_number' => $tempNumber,
                'status' => 'new',
            ]);

            $finalNumber = sprintf('RPT-%s-%04d', $dateStr, $report->id);
            $report->update(['report_number' => $finalNumber]);

            return $finalNumber;
        });

        \Illuminate\Support\Facades\Cache::forget('osis_badges_global_v1');

        return back()
            ->with('success', 'Laporan kesalahan data berhasil dikirim dan akan segera diperiksa oleh pengurus OSIS.')
            ->with('report_number', $reportNumber);
    }
}
