<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementPublicController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Announcement::visiblePublicly()
            ->with(['event:id,name', 'competition:id,name,slug']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        return Inertia::render('public/Announcements', [
            'announcements' => $query->latest('published_at')
                ->paginate(9, ['id', 'event_id', 'competition_id', 'title', 'slug', 'content', 'image', 'published_at'])
                ->withQueryString(),
            'filters' => $request->only(['search']),
        ]);
    }

    public function show(string $slug): Response
    {
        $announcement = Announcement::visiblePublicly()
            ->where('slug', $slug)
            ->with(['event:id,name,period_year', 'competition:id,name,slug'])
            ->firstOrFail(['id', 'event_id', 'competition_id', 'title', 'slug', 'content', 'image', 'published_at']);

        $otherAnnouncements = Announcement::visiblePublicly()
            ->where('id', '!=', $announcement->id)
            ->latest('published_at')
            ->limit(4)
            ->get(['id', 'title', 'slug', 'published_at']);

        return Inertia::render('public/AnnouncementDetail', [
            'announcement' => $announcement,
            'otherAnnouncements' => $otherAnnouncements,
        ]);
    }
}

