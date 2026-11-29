<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Division;
use App\Models\Document;
use App\Models\MediaGallery;
use App\Models\OrganizationPeriod;
use App\Models\OrganizationProfile;
use App\Models\WorkProgram;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrganizationPublicController extends Controller
{
    public function profile(): Response
    {
        $profile = OrganizationProfile::first();
        $adArtDocs = Document::publicVisible()
            ->where('category', 'ad_art')
            ->latest()
            ->get(['id', 'title', 'description', 'original_filename', 'file_size', 'created_at']);

        return Inertia::render('public/Profile', [
            'profile' => $profile,
            'adArtDocs' => $adArtDocs,
        ]);
    }

    public function structure(Request $request): Response
    {
        $periods = OrganizationPeriod::orderByDesc('start_year')->get();
        $selectedPeriodId = $request->integer('period_id')
            ?: ($periods->firstWhere('is_current', true)?->id ?? $periods->first()?->id);

        $selectedPeriod = $periods->firstWhere('id', $selectedPeriodId);

        $divisions = Division::where('is_active', true)
            ->orderBy('sort_order')
            ->with(['officers' => fn ($q) => $q->where('is_public', true)
                ->when($selectedPeriodId, fn ($sub) => $sub->where('period_id', $selectedPeriodId))
                ->orderBy('sort_order')
                ->orderBy('full_name')])
            ->get();

        return Inertia::render('public/Structure', [
            'periods' => $periods,
            'selectedPeriod' => $selectedPeriod,
            'divisions' => $divisions,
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
}

