<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Event;
use App\Models\Participant;
use App\Models\SchoolClass;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CompetitionPublicController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->with(['event:id,name,slug,period_year', 'latestRegistrationPeriod'])
            ->withCount('publicParticipants');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($eventId = $request->integer('event_id')) {
            $query->where('event_id', $eventId);
        }

        if ($type = $request->string('type')->toString()) {
            $query->where('competition_type', $type);
        }

        $competitions = $query->orderBy('name')->get([
            'id', 'event_id', 'name', 'slug', 'description', 'poster',
            'competition_type', 'quota', 'schedule', 'location',
        ]);

        if ($regStatus = $request->string('reg_status')->toString()) {
            $competitions = $competitions
                ->filter(fn ($c) => ($c->latestRegistrationPeriod?->effective_status ?? 'unavailable') === $regStatus)
                ->values();
        }

        return Inertia::render('public/Competitions', [
            'competitions' => $competitions,
            'events' => Event::visiblePublicly()->orderBy('name')->get(['id', 'name', 'period_year']),
            'filters' => $request->only(['search', 'event_id', 'type', 'reg_status']),
        ]);
    }

    public function show(string $slug): Response
    {
        $competition = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->where('slug', $slug)
            ->with(['event:id,name,slug,location,start_date,end_date,period_year', 'latestRegistrationPeriod'])
            ->firstOrFail();

        $publicParticipants = $competition->publicParticipants()
            ->orderBy('class')
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'class', 'team_name', 'updated_at']);

        $relatedAnnouncements = $competition->announcements()
            ->visiblePublicly()
            ->latest('published_at')
            ->limit(3)
            ->get(['id', 'title', 'slug', 'published_at']);

        $totalRegistered = $competition->participants()
            ->whereNotIn('verification_status', ['rejected', 'withdrawn'])
            ->count();

        $classes = SchoolClass::where('is_active', true)
            ->orderBy('grade')
            ->orderBy('name')
            ->get(['id', 'name', 'grade', 'major']);

        return Inertia::render('public/CompetitionDetail', [
            'competition' => $competition->only([
                'id', 'name', 'slug', 'description', 'poster', 'rules', 'requirements',
                'competition_type', 'quota', 'max_entries_per_class', 'schedule', 'location', 'event', 'latestRegistrationPeriod',
            ]),
            'participants' => $publicParticipants,
            'totalRegistered' => $totalRegistered,
            'classes' => $classes,
            'lastUpdated' => $publicParticipants->max('updated_at'),
            'relatedAnnouncements' => $relatedAnnouncements,
        ]);
    }

    public function register(Request $request, string $slug): RedirectResponse
    {
        $competition = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->where('slug', $slug)
            ->with('latestRegistrationPeriod')
            ->firstOrFail();

        $period = $competition->latestRegistrationPeriod;
        if (! $period || $period->effective_status !== 'open') {
            return back()->with('error', 'Maaf, pendaftaran online untuk cabang lomba ini sedang tidak dibuka.');
        }

        $validated = $request->validate([
            'full_name' => ['required', 'string', 'min:3', 'max:180'],
            'school_class_id' => ['nullable', 'exists:school_classes,id'],
            'class' => ['required_without:school_class_id', 'nullable', 'string', 'max:60'],
            'team_name' => [$competition->competition_type === 'team' ? 'required' : 'nullable', 'string', 'max:150'],
            'members' => ['nullable', 'string', 'max:1000'],
            'contact_phone' => ['nullable', 'string', 'max:40'],
        ]);

        $schoolClass = ! empty($validated['school_class_id'])
            ? SchoolClass::find($validated['school_class_id'])
            : null;
        $className = $schoolClass?->name ?? preg_replace('/\s+/', ' ', trim((string) ($validated['class'] ?? '')));
        $fullName = trim($validated['full_name']);
        $teamName = ! empty($validated['team_name']) ? trim($validated['team_name']) : null;

        $result = DB::transaction(function () use ($competition, $period, $validated, $schoolClass, $className, $fullName, $teamName) {
            $lockedCompetition = Competition::whereKey($competition->id)->lockForUpdate()->firstOrFail();

            $effectiveQuota = $period->quota ?? $lockedCompetition->quota;
            $currentCount = $lockedCompetition->participants()
                ->whereNotIn('verification_status', ['rejected', 'withdrawn'])
                ->count();

            if ($effectiveQuota > 0 && $currentCount >= $effectiveQuota) {
                return ['error' => 'Kuota peserta cabang lomba ini sudah penuh.'];
            }

            if ($lockedCompetition->max_entries_per_class && $className !== '') {
                $classCount = $lockedCompetition->participants()
                    ->whereNotIn('verification_status', ['rejected', 'withdrawn'])
                    ->where(function ($q) use ($schoolClass, $className) {
                        if ($schoolClass) {
                            $q->where('school_class_id', $schoolClass->id)
                                ->orWhereRaw('LOWER(TRIM(class)) = ?', [strtolower($className)]);
                        } else {
                            $q->whereRaw('LOWER(TRIM(class)) = ?', [strtolower($className)]);
                        }
                    })
                    ->count();

                if ($classCount >= $lockedCompetition->max_entries_per_class) {
                    return ['error' => "Kelas {$className} sudah mencapai batas maksimal ({$lockedCompetition->max_entries_per_class} entri) untuk lomba ini."];
                }
            }

            $duplicateExists = $lockedCompetition->participants()
                ->whereNotIn('verification_status', ['rejected', 'withdrawn'])
                ->where(function ($q) use ($lockedCompetition, $fullName, $className, $teamName) {
                    if ($lockedCompetition->competition_type === 'team' && $teamName) {
                        $q->whereRaw('LOWER(TRIM(team_name)) = ?', [strtolower($teamName)]);
                    } else {
                        $q->whereRaw('LOWER(TRIM(full_name)) = ?', [strtolower($fullName)])
                            ->whereRaw('LOWER(TRIM(class)) = ?', [strtolower($className)]);
                    }
                })
                ->exists();

            if ($duplicateExists) {
                return ['error' => 'Peserta atau tim dengan nama tersebut sudah terdaftar pada cabang lomba ini.'];
            }

            $year = now()->format('Y');
            $tempToken = 'REG-TMP-'.\Illuminate\Support\Str::upper(\Illuminate\Support\Str::random(10));

            $participant = Participant::create([
                'competition_id' => $lockedCompetition->id,
                'school_class_id' => $schoolClass?->id,
                'registration_number' => $tempToken,
                'full_name' => $fullName,
                'class' => $className,
                'team_name' => $teamName,
                'members' => ! empty($validated['members']) ? trim($validated['members']) : null,
                'verification_status' => 'pending_verification',
                'public_visibility' => false,
                'notes' => ! empty($validated['contact_phone'])
                    ? 'Daftar mandiri online • Kontak: '.trim($validated['contact_phone'])
                    : 'Daftar mandiri online',
                'registered_at' => Carbon::now(),
            ]);

            $regNumber = sprintf('REG-%s-%04d', $year, $participant->id);
            $participant->update(['registration_number' => $regNumber]);

            return ['participant' => $participant];
        });

        if (isset($result['error'])) {
            return back()->with('error', $result['error']);
        }

        $participant = $result['participant'];

        return back()->with(
            'success',
            "Pendaftaran berhasil dikirim! Nomor registrasi Anda: {$participant->registration_number}. Data sedang menunggu verifikasi Sekretaris OSIS sebelum tampil di daftar peserta publik."
        );
    }
}

