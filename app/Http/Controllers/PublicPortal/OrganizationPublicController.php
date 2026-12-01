<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Competition;
use App\Models\Division;
use App\Models\Document;
use App\Models\Event;
use App\Models\MediaGallery;
use App\Models\OrganizationPeriod;
use App\Models\OrganizationProfile;
use App\Models\SchoolLeader;
use App\Models\WorkProgram;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrganizationPublicController extends Controller
{
    public function profile(): Response
    {
        $payload = Cache::remember('osis_public_profile_v1', 60, function () {
            $profile = OrganizationProfile::first();
            $adArtDocs = Document::publicVisible()
                ->where('category', 'ad_art')
                ->latest()
                ->get(['id', 'title', 'description', 'original_filename', 'file_size', 'created_at']);

            return [
                'profile' => $profile,
                'adArtDocs' => $adArtDocs,
            ];
        });

        return Inertia::render('public/Profile', $payload);
    }

    public function structure(Request $request): Response
    {
        $requestedPeriodId = $request->integer('period_id');

        if (! $requestedPeriodId) {
            $payload = Cache::remember('osis_public_structure_current_v1', 60, function () {
                $periods = OrganizationPeriod::orderByDesc('start_year')->get();
                $selectedPeriodId = $periods->firstWhere('is_current', true)?->id ?? $periods->first()?->id;
                $selectedPeriod = $periods->firstWhere('id', $selectedPeriodId);

                $divisions = Division::where('is_active', true)
                    ->orderBy('sort_order')
                    ->with(['officers' => fn ($q) => $q->where('is_public', true)
                        ->when($selectedPeriodId, fn ($sub) => $sub->where('period_id', $selectedPeriodId))
                        ->orderBy('sort_order')
                        ->orderBy('full_name')])
                    ->get();

                $schoolLeaders = SchoolLeader::active()
                    ->get(['id', 'role_key', 'tier_label', 'role_title', 'full_name', 'unit', 'photo', 'quote', 'sort_order']);

                return [
                    'periods' => $periods,
                    'selectedPeriod' => $selectedPeriod,
                    'divisions' => $divisions,
                    'schoolLeaders' => $schoolLeaders,
                ];
            });

            return Inertia::render('public/Structure', $payload);
        }

        $periods = OrganizationPeriod::orderByDesc('start_year')->get();
        $selectedPeriod = $periods->firstWhere('id', $requestedPeriodId);

        $divisions = Division::where('is_active', true)
            ->orderBy('sort_order')
            ->with(['officers' => fn ($q) => $q->where('is_public', true)
                ->where('period_id', $requestedPeriodId)
                ->orderBy('sort_order')
                ->orderBy('full_name')])
            ->get();

        $schoolLeaders = SchoolLeader::active()
            ->get(['id', 'role_key', 'tier_label', 'role_title', 'full_name', 'unit', 'photo', 'quote', 'sort_order']);

        return Inertia::render('public/Structure', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'divisions' => $divisions,
            'schoolLeaders' => $schoolLeaders,
        ]);
    }

    public function programs(Request $request): Response
    {
        $query = WorkProgram::visiblePublicly()
            ->with(['division:id,name', 'period:id,name']);

        if ($divisionId = $request->integer('division_id')) {
            $query->where('division_id', $divisionId);
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        return Inertia::render('public/WorkPrograms', [
            'programs' => $query->orderByDesc('is_featured')->orderBy('target_date')->get(),
            'divisions' => Division::where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'filters' => $request->only(['division_id', 'status']),
        ]);
    }

    public function articles(Request $request): Response
    {
        $query = Article::published()->with('author:id,name');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        return Inertia::render('public/Articles', [
            'articles' => $query->latest('published_at')->paginate(9)->withQueryString(),
            'filters' => $request->only(['search', 'category']),
        ]);
    }

    public function articleDetail(string $slug): Response
    {
        $article = Article::published()
            ->where('slug', $slug)
            ->with('author:id,name,position_title')
            ->firstOrFail();

        $related = Article::published()
            ->where('id', '!=', $article->id)
            ->latest('published_at')
            ->limit(4)
            ->get(['id', 'title', 'slug', 'category', 'published_at']);

        return Inertia::render('public/ArticleDetail', [
            'article' => $article,
            'related' => $related,
        ]);
    }

    public function galleries(Request $request): Response
    {
        $query = MediaGallery::where('is_public', true)->with(['period:id,name', 'event:id,name']);

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        $categories = MediaGallery::where('is_public', true)
            ->distinct()
            ->pluck('category')
            ->filter()
            ->values();

        return Inertia::render('public/Galleries', [
            'galleries' => $query->latest('activity_date')->latest()->paginate(12)->withQueryString(),
            'categories' => $categories,
            'filters' => $request->only(['category']),
        ]);
    }

    public function documents(Request $request): Response
    {
        $query = Document::publicVisible()->with('period:id,name');

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        return Inertia::render('public/Documents', [
            'documents' => $query->latest()->get([
                'id', 'title', 'description', 'category', 'original_filename', 'file_size', 'period_id', 'created_at',
            ]),
            'filters' => $request->only(['category']),
        ]);
    }

    public function downloadPublicDocument(Document $document): StreamedResponse
    {
        // Strictly block internal or archived documents from public download!
        if ($document->access_level !== 'public' || $document->is_archived) {
            abort(403, 'Dokumen ini bersifat internal dan tidak tersedia untuk publik.');
        }

        if (! Storage::disk('local')->exists($document->file_path)) {
            abort(404, 'File dokumen tidak ditemukan.');
        }

        return Storage::disk('local')->download($document->file_path, $document->original_filename);
    }

    public function contact(): Response
    {
        return Inertia::render('public/Contact', [
            'profile' => OrganizationProfile::first(),
        ]);
    }

    public function calendar(): Response
    {
        $items = Cache::remember('osis_public_calendar_v1', 60, function () {
            $items = collect();

            Event::visiblePublicly()
                ->whereNotNull('start_date')
                ->get(['id', 'name', 'slug', 'location', 'start_date', 'end_date', 'status'])
                ->each(function ($e) use ($items) {
                    $items->push([
                        'id' => 'event-'.$e->id,
                        'type' => 'event',
                        'title' => $e->name,
                        'date' => $e->start_date->toDateString(),
                        'end_date' => $e->end_date?->toDateString(),
                        'subtitle' => $e->location ?: 'SMK Negeri 1 Air Putih',
                        'badge' => 'Kegiatan OSIS',
                        'href' => '/kegiatan',
                    ]);
                });

            WorkProgram::visiblePublicly()
                ->whereNotNull('target_date')
                ->with('division:id,name')
                ->get(['id', 'name', 'division_id', 'target_date', 'status', 'progress_percent'])
                ->each(function ($p) use ($items) {
                    $items->push([
                        'id' => 'program-'.$p->id,
                        'type' => 'program',
                        'title' => $p->name,
                        'date' => $p->target_date->toDateString(),
                        'end_date' => null,
                        'subtitle' => ($p->division?->name ?? 'OSIS')." • Progres {$p->progress_percent}%",
                        'badge' => 'Program Kerja',
                        'href' => '/program-kerja',
                    ]);
                });

            Competition::published()
                ->with(['latestRegistrationPeriod', 'event:id,name'])
                ->get(['id', 'event_id', 'name', 'slug'])
                ->each(function ($c) use ($items) {
                    $period = $c->latestRegistrationPeriod;
                    if (! $period || ! $period->start_at) {
                        return;
                    }
                    $items->push([
                        'id' => 'comp-'.$c->id,
                        'type' => 'competition',
                        'title' => "Pendaftaran: {$c->name}",
                        'date' => $period->start_at->toDateString(),
                        'end_date' => $period->end_at?->toDateString(),
                        'subtitle' => ($c->event?->name ?? 'Lomba OSIS').' • Status: '.strtoupper($period->effective_status),
                        'badge' => 'Pendaftaran Lomba',
                        'href' => '/lomba/'.$c->slug,
                    ]);
                });

            return $items->sortBy('date')->values();
        });

        return Inertia::render('public/Calendar', [
            'items' => $items,
        ]);
    }
}

