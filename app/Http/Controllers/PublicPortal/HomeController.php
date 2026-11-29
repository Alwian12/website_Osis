<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Article;
use App\Models\Competition;
use App\Models\Division;
use App\Models\Document;
use App\Models\Event;
use App\Models\MediaGallery;
use App\Models\OfficerProfile;
use App\Models\OrganizationProfile;
use App\Models\Participant;
use App\Models\WorkProgram;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $profile = OrganizationProfile::first();

        $featuredPrograms = WorkProgram::visiblePublicly()
            ->with('division:id,name')
            ->orderByDesc('is_featured')
            ->orderBy('target_date')
            ->limit(6)
            ->get();

        $activeEvents = Event::visiblePublicly()
            ->withCount(['competitions' => fn ($q) => $q->where('publication_status', 'published')])
            ->orderBy('start_date')
            ->limit(4)
            ->get(['id', 'name', 'slug', 'description', 'poster', 'location', 'start_date', 'end_date', 'period_year', 'status']);

        $featuredCompetitions = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->with(['event:id,name,slug', 'latestRegistrationPeriod'])
            ->withCount('publicParticipants')
            ->latest()
            ->limit(6)
            ->get(['id', 'event_id', 'name', 'slug', 'description', 'poster', 'competition_type', 'quota', 'schedule', 'location']);

        $latestArticles = Article::published()
            ->with('author:id,name')
            ->latest('published_at')
            ->limit(4)
            ->get(['id', 'title', 'slug', 'category', 'excerpt', 'cover_image', 'author_id', 'published_at']);

        $latestAnnouncements = Announcement::visiblePublicly()
            ->with(['event:id,name', 'competition:id,name'])
            ->latest('published_at')
            ->limit(4)
            ->get(['id', 'event_id', 'competition_id', 'title', 'slug', 'content', 'image', 'published_at']);

        $latestGalleries = MediaGallery::where('is_public', true)
            ->latest('activity_date')
            ->latest()
            ->limit(6)
            ->get(['id', 'title', 'category', 'description', 'image_path', 'activity_date']);

        $coreOfficers = OfficerProfile::with('division:id,name')
            ->where('is_public', true)
            ->whereHas('division', fn ($q) => $q->where('slug', 'pengurus-inti'))
            ->orderBy('sort_order')
            ->limit(6)
            ->get(['id', 'division_id', 'full_name', 'position_title', 'class_name', 'photo']);

        $divisions = Division::where('is_active', true)
            ->where('slug', '!=', 'pengurus-inti')
            ->withCount([
                'officers' => fn ($q) => $q->where('is_public', true),
                'workPrograms' => fn ($q) => $q->visiblePublicly(),
            ])
            ->orderBy('sort_order')
            ->get(['id', 'name', 'slug', 'description']);

        return Inertia::render('public/Home', [
            'profile' => $profile,
            'featuredPrograms' => $featuredPrograms,
            'activeEvents' => $activeEvents,
            'featuredCompetitions' => $featuredCompetitions,
            'latestArticles' => $latestArticles,
            'latestAnnouncements' => $latestAnnouncements,
            'latestGalleries' => $latestGalleries,
            'coreOfficers' => $coreOfficers,
            'divisions' => $divisions,
            'summary' => [
                'programs_count' => WorkProgram::visiblePublicly()->count(),
                'officers_count' => OfficerProfile::where('is_public', true)->count(),
                'events_count' => Event::visiblePublicly()->count(),
                'competitions_count' => Competition::published()->whereHas('event', fn ($q) => $q->visiblePublicly())->count(),
                'public_participants_count' => Participant::publiclyVisible()->count(),
                'announcements_count' => Announcement::visiblePublicly()->count(),
                'documents_count' => Document::publicVisible()->count(),
            ],
        ]);
    }
}
