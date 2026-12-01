<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Article;
use App\Models\Competition;
use App\Models\Document;
use App\Models\Event;
use App\Models\Extracurricular;
use App\Models\OfficerProfile;
use App\Models\WorkProgram;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = trim($request->string('q')->toString());
        if (mb_strlen($q) < 2) {
            return response()->json(['results' => []]);
        }

        $results = collect();

        Article::published()
            ->where(fn ($w) => $w->where('title', 'like', "%{$q}%")->orWhere('excerpt', 'like', "%{$q}%"))
            ->latest('published_at')
            ->limit(4)
            ->get(['title', 'slug', 'category'])
            ->each(fn ($a) => $results->push([
                'type' => 'Berita',
                'title' => $a->title,
                'subtitle' => strtoupper($a->category),
                'href' => '/berita/'.$a->slug,
            ]));

        Announcement::visiblePublicly()
            ->where('title', 'like', "%{$q}%")
            ->latest('published_at')
            ->limit(4)
            ->get(['title', 'slug'])
            ->each(fn ($a) => $results->push([
                'type' => 'Pengumuman',
                'title' => $a->title,
                'subtitle' => 'Pengumuman Resmi OSIS',
                'href' => '/pengumuman/'.$a->slug,
            ]));

        Competition::published()
            ->where('name', 'like', "%{$q}%")
            ->limit(4)
            ->get(['name', 'slug', 'competition_type'])
            ->each(fn ($c) => $results->push([
                'type' => 'Lomba',
                'title' => $c->name,
                'subtitle' => $c->competition_type === 'team' ? 'Lomba Tim' : 'Lomba Individu',
                'href' => '/lomba/'.$c->slug,
            ]));

        Event::visiblePublicly()
            ->where('name', 'like', "%{$q}%")
            ->limit(3)
            ->get(['name', 'location'])
            ->each(fn ($e) => $results->push([
                'type' => 'Kegiatan',
                'title' => $e->name,
                'subtitle' => $e->location ?: 'Agenda OSIS',
                'href' => '/kegiatan',
            ]));

        WorkProgram::visiblePublicly()
            ->where('name', 'like', "%{$q}%")
            ->limit(3)
            ->get(['name', 'progress_percent'])
            ->each(fn ($p) => $results->push([
                'type' => 'Program Kerja',
                'title' => $p->name,
                'subtitle' => "Progres {$p->progress_percent}%",
                'href' => '/program-kerja',
            ]));

        Extracurricular::where('is_active', true)
            ->where(fn ($w) => $w->where('name', 'like', "%{$q}%")->orWhere('category', 'like', "%{$q}%"))
            ->limit(3)
            ->get(['name', 'category', 'schedule'])
            ->each(fn ($ek) => $results->push([
                'type' => 'Ekstrakurikuler',
                'title' => $ek->name,
                'subtitle' => $ek->schedule ?: $ek->category,
                'href' => '/ekstrakurikuler',
            ]));

        Document::publicVisible()
            ->where('title', 'like', "%{$q}%")
            ->limit(3)
            ->get(['id', 'title', 'category'])
            ->each(fn ($d) => $results->push([
                'type' => 'Dokumen',
                'title' => $d->title,
                'subtitle' => strtoupper($d->category),
                'href' => '/dokumen',
            ]));

        OfficerProfile::where('is_public', true)
            ->where(fn ($w) => $w->where('full_name', 'like', "%{$q}%")->orWhere('position_title', 'like', "%{$q}%"))
            ->limit(4)
            ->get(['full_name', 'position_title', 'class_name'])
            ->each(fn ($o) => $results->push([
                'type' => 'Pengurus OSIS',
                'title' => $o->full_name,
                'subtitle' => $o->position_title.($o->class_name ? " • {$o->class_name}" : ''),
                'href' => '/struktur',
            ]));

        return response()->json([
            'results' => $results->take(15)->values(),
        ]);
    }
}

