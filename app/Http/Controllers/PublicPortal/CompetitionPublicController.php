<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Event;
use Illuminate\Http\Request;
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

        return Inertia::render('public/CompetitionDetail', [
            'competition' => $competition->only([
                'id', 'name', 'slug', 'description', 'poster', 'rules', 'requirements',
                'competition_type', 'quota', 'schedule', 'location', 'event', 'latestRegistrationPeriod',
            ]),
            'participants' => $publicParticipants,
            'lastUpdated' => $publicParticipants->max('updated_at'),
            'relatedAnnouncements' => $relatedAnnouncements,
        ]);
    }
}

