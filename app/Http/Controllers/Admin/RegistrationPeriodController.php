<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\RegistrationPeriod;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RegistrationPeriodController extends Controller
{
    public function index(Request $request): Response
    {
        $query = RegistrationPeriod::with(['competition:id,event_id,name,quota', 'competition.event:id,name'])
            ->latest('start_at');

        if ($competitionId = $request->integer('competition_id')) {
            $query->where('competition_id', $competitionId);
        }

        return Inertia::render('admin/RegistrationPeriods', [
            'periods' => $query->paginate(12)->withQueryString(),
            'competitions' => Competition::with('event:id,name')
                ->where('publication_status', '!=', 'archived')
                ->orderBy('name')
                ->get(['id', 'event_id', 'name', 'quota']),
            'filters' => $request->only(['competition_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'quota' => ['nullable', 'integer', 'min:1'],
            'status' => ['required', 'in:upcoming,open,closed,unavailable'],
            'manual_override' => ['boolean'],
        ]);

        $period = RegistrationPeriod::create([
            ...$validated,
            'manual_override' => (bool) ($validated['manual_override'] ?? false),
        ]);

        ActivityLogger::log('period.created', 'Menambahkan periode pendaftaran untuk '.$period->competition->name, $period, null, $period->only(['start_at', 'end_at', 'status', 'manual_override']));

        return back()->with('success', 'Periode pendaftaran berhasil ditambahkan.');
    }

    public function update(Request $request, RegistrationPeriod $registrationPeriod): RedirectResponse
    {
        $validated = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'start_at' => ['required', 'date'],
            'end_at' => ['required', 'date', 'after:start_at'],
            'quota' => ['nullable', 'integer', 'min:1'],
            'status' => ['required', 'in:upcoming,open,closed,unavailable'],
            'manual_override' => ['boolean'],
        ]);

        $old = $registrationPeriod->only(['start_at', 'end_at', 'status', 'manual_override']);
        $registrationPeriod->update([
            ...$validated,
            'manual_override' => (bool) ($validated['manual_override'] ?? false),
        ]);

        ActivityLogger::log('period.updated', 'Memperbarui periode pendaftaran untuk '.$registrationPeriod->competition->name, $registrationPeriod, $old, $registrationPeriod->only(['start_at', 'end_at', 'status', 'manual_override']));

        return back()->with('success', 'Periode pendaftaran berhasil diperbarui.');
    }

    public function destroy(RegistrationPeriod $registrationPeriod): RedirectResponse
    {
        $compName = $registrationPeriod->competition?->name ?? 'Lomba';
        $registrationPeriod->delete();

        ActivityLogger::log('period.deleted', "Menghapus periode pendaftaran {$compName}", $registrationPeriod);

        return back()->with('success', 'Periode pendaftaran dihapus.');
    }
}

