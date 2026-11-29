<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use Inertia\Inertia;
use Inertia\Response;

class PeriodPublicController extends Controller
{
    public function index(): Response
    {
        $competitions = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->with(['event:id,name,period_year', 'latestRegistrationPeriod'])
            ->withCount('publicParticipants')
            ->orderBy('name')
            ->get(['id', 'event_id', 'name', 'slug', 'competition_type', 'quota', 'schedule', 'location']);

        return Inertia::render('public/RegistrationPeriods', [
            'competitions' => $competitions,
        ]);
    }
}

