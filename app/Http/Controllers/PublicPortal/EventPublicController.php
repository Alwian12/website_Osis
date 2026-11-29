<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Event;
use Inertia\Inertia;
use Inertia\Response;

class EventPublicController extends Controller
{
    public function index(): Response
    {
        $events = Event::visiblePublicly()
            ->with(['competitions' => fn ($q) => $q->published()->with('latestRegistrationPeriod')->withCount('publicParticipants')])
            ->orderByDesc('start_date')
            ->get(['id', 'name', 'slug', 'description', 'poster', 'location', 'start_date', 'end_date', 'period_year', 'status']);

        return Inertia::render('public/Events', [
            'events' => $events,
        ]);
    }
}

