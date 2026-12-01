<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Article;
use App\Models\Competition;
use App\Models\Division;
use App\Models\Document;
use App\Models\Event;
use App\Models\Extracurricular;
use App\Models\MediaGallery;
use App\Models\OfficerProfile;
use App\Models\OrganizationProfile;
use App\Models\Participant;
use App\Models\Poll;
use App\Models\SchoolLeader;
use App\Models\WorkProgram;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $payload = Cache::remember('osis_public_home_v1', 45, function () {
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

            $schoolLeaders = SchoolLeader::active()
                ->get(['id', 'role_key', 'tier_label', 'role_title', 'full_name', 'unit', 'photo', 'quote', 'sort_order']);

            return [
                'profile' => $profile,
                'schoolLeaders' => $schoolLeaders,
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
                    'extracurriculars_count' => Extracurricular::where('is_active', true)->count(),
                    'active_polls_count' => Poll::where('is_active', true)->count(),
                ],
            ];
        });

        return Inertia::render('public/Home', $payload);
    }

    public function sitemap(): \Illuminate\Http\Response
    {
        $xml = Cache::remember('osis_public_sitemap_v1', 300, function () {
            $staticUrls = [
                '/', '/profil', '/struktur', '/program-kerja', '/kalender', '/ekstrakurikuler', '/polling', '/kegiatan',
                '/lomba', '/periode-pendaftaran', '/peserta', '/berita',
                '/pengumuman', '/dokumentasi', '/dokumen', '/aspirasi',
                '/pengaduan-bullying', '/kontak',
            ];

            $urls = collect($staticUrls)->map(fn ($path) => [
                'loc' => url($path),
                'lastmod' => now()->toDateString(),
            ]);

            Article::published()->latest('published_at')->limit(100)->get(['slug', 'updated_at'])
                ->each(fn ($a) => $urls->push(['loc' => url('/berita/'.$a->slug), 'lastmod' => $a->updated_at?->toDateString() ?? now()->toDateString()]));

            Announcement::visiblePublicly()->latest('published_at')->limit(100)->get(['slug', 'updated_at'])
                ->each(fn ($a) => $urls->push(['loc' => url('/pengumuman/'.$a->slug), 'lastmod' => $a->updated_at?->toDateString() ?? now()->toDateString()]));

            $out = '<?xml version="1.0" encoding="UTF-8"?>'."\n";
            $out .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
            foreach ($urls as $u) {
                $out .= '  <url><loc>'.e($u['loc']).'</loc><lastmod>'.$u['lastmod'].'</lastmod></url>'."\n";
            }
            $out .= '</urlset>';

            return $out;
        });

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8', 'Cache-Control' => 'public, max-age=300']);
    }
}
