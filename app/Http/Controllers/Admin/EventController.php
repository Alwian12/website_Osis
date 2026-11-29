<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Event::withCount('competitions')
            ->with('creator:id,name')
            ->where('status', '!=', 'archived');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('period_year', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        return Inertia::render('admin/Events', [
            'events' => $query->latest()->paginate(10)->withQueryString(),
            'filters' => $request->only(['search', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'location' => ['nullable', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'period_year' => ['required', 'string', 'max:20'],
            'status' => ['required', 'in:draft,upcoming,ongoing,completed,archived'],
            'is_active' => ['boolean'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $slug = Str::slug($validated['name']);
        if (Event::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $posterPath = null;
        if ($request->hasFile('poster')) {
            $posterPath = ImageUploadService::storeOptimized($request->file('poster'), 'posters/events', 1600);
        }

        $event = Event::create([
            ...$validated,
            'slug' => $slug,
            'poster' => $posterPath,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('event.created', "Membuat kegiatan \"{$event->name}\"", $event, null, $event->only(['name', 'status', 'period_year']));

        return back()->with('success', 'Kegiatan berhasil ditambahkan.');
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'location' => ['nullable', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'period_year' => ['required', 'string', 'max:20'],
            'status' => ['required', 'in:draft,upcoming,ongoing,completed,archived'],
            'is_active' => ['boolean'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $old = $event->only(['name', 'status', 'is_active', 'period_year']);

        if ($request->hasFile('poster')) {
            if ($event->poster) {
                Storage::disk('public')->delete($event->poster);
            }
            $validated['poster'] = ImageUploadService::storeOptimized($request->file('poster'), 'posters/events', 1600);
        } else {
            unset($validated['poster']);
        }

        $event->update($validated);

        ActivityLogger::log('event.updated', "Memperbarui kegiatan \"{$event->name}\"", $event, $old, $event->only(['name', 'status', 'is_active', 'period_year']));

        return back()->with('success', 'Kegiatan berhasil diperbarui.');
    }

    public function archive(Event $event): RedirectResponse
    {
        DB::transaction(function () use ($event) {
            $old = ['status' => $event->status, 'is_active' => $event->is_active];
            $event->update(['status' => 'archived', 'is_active' => false]);
            $event->competitions()->update(['publication_status' => 'archived']);

            ActivityLogger::log('event.archived', "Mengarsipkan kegiatan \"{$event->name}\"", $event, $old, ['status' => 'archived', 'is_active' => false]);
        });

        return back()->with('success', 'Kegiatan dipindahkan ke arsip.');
    }

    public function restoreArchive(Event $event): RedirectResponse
    {
        DB::transaction(function () use ($event) {
            $event->update(['status' => 'completed', 'is_active' => true]);
            $event->competitions()->update(['publication_status' => 'published']);

            ActivityLogger::log('event.restored', "Mengaktifkan kembali kegiatan \"{$event->name}\" dari arsip", $event);
        });

        return back()->with('success', 'Kegiatan dikembalikan dari arsip.');
    }

    public function destroy(Event $event): RedirectResponse
    {
        $name = $event->name;
        $event->delete();

        ActivityLogger::log('event.deleted', "Menghapus kegiatan \"{$name}\"", $event);

        return back()->with('success', 'Kegiatan berhasil dihapus.');
    }
}

