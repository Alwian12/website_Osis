<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Competition;
use App\Models\Event;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Announcement::with(['event:id,name', 'competition:id,name', 'creator:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where('title', 'like', "%{$search}%");
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('publication_status', $status);
        }

        return Inertia::render('admin/Announcements', [
            'announcements' => $query->latest()->paginate(10)->withQueryString(),
            'events' => Event::where('status', '!=', 'archived')->orderBy('name')->get(['id', 'name']),
            'competitions' => Competition::where('publication_status', '!=', 'archived')->orderBy('name')->get(['id', 'event_id', 'name']),
            'filters' => $request->only(['search', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'event_id' => ['nullable', 'exists:events,id'],
            'competition_id' => ['nullable', 'exists:competitions,id'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'publication_status' => ['required', 'in:draft,scheduled,published,archived'],
            'published_at' => ['nullable', 'date'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $slug = Str::slug($validated['title']);
        if (Announcement::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = ImageUploadService::storeOptimized($request->file('image'), 'announcements', 1600);
        }

        $publishedAt = $validated['published_at'] ?? null;
        if ($validated['publication_status'] === 'published' && ! $publishedAt) {
            $publishedAt = Carbon::now();
        }

        $announcement = Announcement::create([
            ...$validated,
            'slug' => $slug,
            'image' => $imagePath,
            'published_at' => $publishedAt,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log(
            $announcement->publication_status === 'published' ? 'announcement.published' : 'announcement.created',
            "Membuat pengumuman \"{$announcement->title}\"",
            $announcement,
            null,
            $announcement->only(['title', 'publication_status'])
        );

        return back()->with('success', 'Pengumuman berhasil disimpan.');
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $validated = $request->validate([
            'event_id' => ['nullable', 'exists:events,id'],
            'competition_id' => ['nullable', 'exists:competitions,id'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'publication_status' => ['required', 'in:draft,scheduled,published,archived'],
            'published_at' => ['nullable', 'date'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $old = $announcement->only(['title', 'publication_status']);

        if ($request->hasFile('image')) {
            if ($announcement->image) {
                Storage::disk('public')->delete($announcement->image);
            }
            $validated['image'] = ImageUploadService::storeOptimized($request->file('image'), 'announcements', 1600);
        } else {
            unset($validated['image']);
        }

        if ($validated['publication_status'] === 'published' && empty($validated['published_at'])) {
            $validated['published_at'] = $announcement->published_at ?? Carbon::now();
        }

        $announcement->update($validated);

        ActivityLogger::log(
            $validated['publication_status'] === 'published' && $old['publication_status'] !== 'published' ? 'announcement.published' : 'announcement.updated',
            "Memperbarui pengumuman \"{$announcement->title}\"",
            $announcement,
            $old,
            $announcement->only(['title', 'publication_status'])
        );

        return back()->with('success', 'Pengumuman berhasil diperbarui.');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        $title = $announcement->title;
        $announcement->delete();

        ActivityLogger::log('announcement.deleted', "Menghapus pengumuman \"{$title}\"", $announcement);

        return back()->with('success', 'Pengumuman berhasil dihapus.');
    }
}

