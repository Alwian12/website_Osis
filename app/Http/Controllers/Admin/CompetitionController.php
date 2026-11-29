<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Event;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CompetitionController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Competition::with(['event:id,name,status', 'latestRegistrationPeriod'])
            ->withCount('participants');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($eventId = $request->integer('event_id')) {
            $query->where('event_id', $eventId);
        }

        if ($type = $request->string('type')->toString()) {
            $query->where('competition_type', $type);
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('publication_status', $status);
        }

        return Inertia::render('admin/Competitions', [
            'competitions' => $query->latest()->paginate(10)->withQueryString(),
            'events' => Event::where('status', '!=', 'archived')->orderBy('name')->get(['id', 'name', 'period_year']),
            'filters' => $request->only(['search', 'event_id', 'type', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'event_id' => ['required', 'exists:events,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'rules' => ['nullable', 'string'],
            'requirements' => ['nullable', 'string'],
            'competition_type' => ['required', 'in:individual,team'],
            'quota' => ['required', 'integer', 'min:1', 'max:1000'],
            'max_entries_per_class' => ['nullable', 'integer', 'min:1', 'max:10'],
            'schedule' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'publication_status' => ['required', 'in:draft,published,archived'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $slug = Str::slug($validated['name']);
        if (Competition::withTrashed()->where('event_id', $validated['event_id'])->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        if ($request->hasFile('poster')) {
            $validated['poster'] = ImageUploadService::storeOptimized($request->file('poster'), 'posters/competitions', 1600);
        }

        $competition = Competition::create([
            ...$validated,
            'slug' => $slug,
        ]);

        ActivityLogger::log('competition.created', "Menambah cabang lomba \"{$competition->name}\"", $competition, null, $competition->only(['name', 'competition_type', 'quota', 'publication_status']));

        return back()->with('success', 'Cabang lomba berhasil ditambahkan.');
    }

    public function update(Request $request, Competition $competition): RedirectResponse
    {
        $validated = $request->validate([
            'event_id' => ['required', 'exists:events,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'rules' => ['nullable', 'string'],
            'requirements' => ['nullable', 'string'],
            'competition_type' => ['required', 'in:individual,team'],
            'quota' => ['required', 'integer', 'min:1', 'max:1000'],
            'max_entries_per_class' => ['nullable', 'integer', 'min:1', 'max:10'],
            'schedule' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'publication_status' => ['required', 'in:draft,published,archived'],
            'poster' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $old = $competition->only(['name', 'competition_type', 'quota', 'publication_status']);

        if ($request->hasFile('poster')) {
            if ($competition->poster) {
                Storage::disk('public')->delete($competition->poster);
            }
            $validated['poster'] = ImageUploadService::storeOptimized($request->file('poster'), 'posters/competitions', 1600);
        } else {
            unset($validated['poster']);
        }

        $competition->update($validated);

        ActivityLogger::log('competition.updated', "Memperbarui cabang lomba \"{$competition->name}\"", $competition, $old, $competition->only(['name', 'competition_type', 'quota', 'publication_status']));

        return back()->with('success', 'Cabang lomba berhasil diperbarui.');
    }

    public function destroy(Competition $competition): RedirectResponse
    {
        $name = $competition->name;
        $competition->delete();

        ActivityLogger::log('competition.deleted', "Menghapus cabang lomba \"{$name}\"", $competition);

        return back()->with('success', 'Cabang lomba berhasil dihapus.');
    }
}

