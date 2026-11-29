<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Participant;
use App\Models\SchoolClass;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ParticipantController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Participant::with(['competition:id,event_id,name,competition_type', 'competition.event:id,name', 'statusUpdater:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('class', 'like', "%{$search}%")
                    ->orWhere('team_name', 'like', "%{$search}%")
                    ->orWhere('registration_number', 'like', "%{$search}%");
            });
        }

        if ($competitionId = $request->integer('competition_id')) {
            $query->where('competition_id', $competitionId);
        }

        if ($status = $request->string('verification_status')->toString()) {
            $query->where('verification_status', $status);
        }

        if ($request->filled('public_visibility') && in_array($request->public_visibility, ['0', '1'], true)) {
            $query->where('public_visibility', (bool) $request->public_visibility);
        }

        $sortBy = in_array($request->string('sort')->toString(), ['full_name', 'class', 'registered_at', 'verification_status'])
            ? $request->string('sort')->toString()
            : 'registered_at';
        $sortDir = $request->string('dir')->toString() === 'asc' ? 'asc' : 'desc';

        return Inertia::render('admin/Participants', [
            'participants' => $query->orderBy($sortBy, $sortDir)->paginate(15)->withQueryString(),
            'competitions' => Competition::with('event:id,name')
                ->orderBy('name')
                ->get(['id', 'event_id', 'name', 'competition_type', 'quota', 'max_entries_per_class']),
            'schoolClasses' => SchoolClass::active()
                ->orderByRaw("CASE grade WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
                ->orderBy('name')
                ->get(['id', 'name', 'grade', 'major']),
            'filters' => $request->only(['search', 'competition_id', 'verification_status', 'public_visibility', 'sort', 'dir']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'school_class_id' => ['nullable', 'exists:school_classes,id'],
            'full_name' => ['required', 'string', 'max:255'],
            'class' => ['required_without:school_class_id', 'nullable', 'string', 'max:50'],
            'team_name' => ['nullable', 'string', 'max:255'],
            'members' => ['nullable', 'string', 'max:1000'],
            'verification_status' => ['required', 'in:pending_verification,under_review,needs_revision,accepted,rejected'],
            'public_visibility' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['school_class_id'])) {
            $sc = SchoolClass::find($validated['school_class_id']);
            if ($sc) {
                $validated['class'] = $sc->name;
            }
        }

        $competition = Competition::with('latestRegistrationPeriod')->findOrFail($validated['competition_id']);

        // Quota enforcement (excluding rejected participants)
        $effectiveQuota = $competition->latestRegistrationPeriod?->quota ?? $competition->quota;
        $currentCount = Participant::where('competition_id', $competition->id)
            ->where('verification_status', '!=', 'rejected')
            ->count();

        if ($validated['verification_status'] !== 'rejected' && $currentCount >= $effectiveQuota) {
            throw ValidationException::withMessages([
                'competition_id' => "Kuota cabang lomba \"{$competition->name}\" sudah penuh ({$currentCount}/{$effectiveQuota}).",
            ]);
        }

        $this->ensureNoDuplicate($competition, $validated);

        $participant = DB::transaction(function () use ($request, $validated) {
            $year = Carbon::now()->format('Y');
            $nextNumber = (Participant::withTrashed()->max('id') ?? 0) + 1;
            $regNumber = sprintf('REG-%s-%04d', $year, $nextNumber);

            $p = Participant::create([
                ...$validated,
                'registration_number' => $regNumber,
                'public_visibility' => (bool) ($validated['public_visibility'] ?? false) && $validated['verification_status'] === 'accepted',
                'registered_at' => Carbon::now(),
                'status_updated_at' => Carbon::now(),
                'status_updated_by' => $request->user()->id,
                'created_by' => $request->user()->id,
            ]);

            ActivityLogger::log('participant.created', "Menambahkan peserta \"{$p->full_name}\" ({$p->class})", $p, null, $p->only(['full_name', 'class', 'competition_id', 'verification_status', 'public_visibility']));

            return $p;
        });

        return back()->with('success', "Peserta {$participant->full_name} berhasil ditambahkan ({$participant->registration_number}).");
    }

    public function update(Request $request, Participant $participant): RedirectResponse
    {
        $validated = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'school_class_id' => ['nullable', 'exists:school_classes,id'],
            'full_name' => ['required', 'string', 'max:255'],
            'class' => ['required_without:school_class_id', 'nullable', 'string', 'max:50'],
            'team_name' => ['nullable', 'string', 'max:255'],
            'members' => ['nullable', 'string', 'max:1000'],
            'verification_status' => ['required', 'in:pending_verification,under_review,needs_revision,accepted,rejected'],
            'public_visibility' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['school_class_id'])) {
            $sc = SchoolClass::find($validated['school_class_id']);
            if ($sc) {
                $validated['class'] = $sc->name;
            }
        }

        $competition = Competition::findOrFail($validated['competition_id']);
        $this->ensureNoDuplicate($competition, $validated, $participant->id);

        DB::transaction(function () use ($request, $participant, $validated) {
            $old = $participant->only(['full_name', 'class', 'team_name', 'verification_status', 'public_visibility']);
            $statusChanged = $participant->verification_status !== $validated['verification_status'];

            $participant->update([
                ...$validated,
                'public_visibility' => (bool) ($validated['public_visibility'] ?? false) && $validated['verification_status'] === 'accepted',
                'status_updated_at' => $statusChanged ? Carbon::now() : $participant->status_updated_at,
                'status_updated_by' => $statusChanged ? $request->user()->id : $participant->status_updated_by,
            ]);

            ActivityLogger::log(
                $statusChanged ? 'participant.status_updated' : 'participant.updated',
                "Memperbarui data peserta \"{$participant->full_name}\" ({$participant->class})",
                $participant,
                $old,
                $participant->only(['full_name', 'class', 'team_name', 'verification_status', 'public_visibility'])
            );
        });

        return back()->with('success', 'Data peserta berhasil diperbarui.');
    }

    public function updateStatus(Request $request, Participant $participant): RedirectResponse
    {
        $validated = $request->validate([
            'verification_status' => ['required', 'in:pending_verification,under_review,needs_revision,accepted,rejected'],
            'public_visibility' => ['boolean'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($request, $participant, $validated) {
            $old = $participant->only(['verification_status', 'public_visibility']);
            $canPublish = (bool) ($validated['public_visibility'] ?? $participant->public_visibility)
                && $validated['verification_status'] === 'accepted';

            $participant->update([
                'verification_status' => $validated['verification_status'],
                'public_visibility' => $canPublish,
                'notes' => array_key_exists('notes', $validated) ? $validated['notes'] : $participant->notes,
                'status_updated_at' => Carbon::now(),
                'status_updated_by' => $request->user()->id,
            ]);

            ActivityLogger::log(
                'participant.status_updated',
                "Mengubah status peserta \"{$participant->full_name}\" menjadi {$validated['verification_status']}",
                $participant,
                $old,
                $participant->only(['verification_status', 'public_visibility'])
            );
        });

        return back()->with('success', 'Status peserta berhasil diperbarui.');
    }

    public function bulkUpdateStatus(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:participants,id'],
            'verification_status' => ['required', 'in:pending_verification,under_review,needs_revision,accepted,rejected'],
            'public_visibility' => ['required', 'boolean'],
        ]);

        $canPublish = $validated['public_visibility'] && $validated['verification_status'] === 'accepted';

        $count = DB::transaction(function () use ($request, $validated, $canPublish) {
            $updated = Participant::whereIn('id', $validated['ids'])->update([
                'verification_status' => $validated['verification_status'],
                'public_visibility' => $canPublish,
                'status_updated_at' => Carbon::now(),
                'status_updated_by' => $request->user()->id,
            ]);

            ActivityLogger::log(
                'participant.bulk_status_updated',
                "Memperbarui status {$updated} peserta sekaligus menjadi {$validated['verification_status']}".($canPublish ? ' (Publik)' : ''),
                null,
                null,
                ['ids' => $validated['ids'], 'verification_status' => $validated['verification_status'], 'public_visibility' => $canPublish]
            );

            return $updated;
        });

        return back()->with('success', "{$count} peserta berhasil diperbarui sekaligus.");
    }

    public function destroy(Participant $participant): RedirectResponse
    {
        DB::transaction(function () use ($participant) {
            $name = $participant->full_name;
            $participant->delete();
            ActivityLogger::log('participant.deleted', "Menghapus peserta \"{$name}\"", $participant);
        });

        return back()->with('success', 'Data peserta dihapus.');
    }

    private function ensureNoDuplicate(Competition $competition, array $validated, ?int $ignoreId = null): void
    {
        $duplicatePerson = Participant::where('competition_id', $competition->id)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->whereRaw('LOWER(full_name) = ?', [mb_strtolower(trim($validated['full_name']))])
            ->whereRaw('LOWER(class) = ?', [mb_strtolower(trim($validated['class']))])
            ->exists();

        if ($duplicatePerson) {
            throw ValidationException::withMessages([
                'full_name' => 'Peserta dengan nama dan kelas yang sama sudah terdaftar pada cabang lomba ini.',
            ]);
        }

        if ($competition->competition_type === 'team' && ! empty($validated['team_name'])) {
            $duplicateTeam = Participant::where('competition_id', $competition->id)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->whereRaw('LOWER(team_name) = ?', [mb_strtolower(trim($validated['team_name']))])
                ->exists();

            if ($duplicateTeam) {
                throw ValidationException::withMessages([
                    'team_name' => 'Nama tim tersebut sudah terdaftar pada cabang lomba ini.',
                ]);
            }
        }
    }
}
