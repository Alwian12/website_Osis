<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Participant;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ArchiveController extends Controller
{
    public function index(Request $request): Response
    {
        $archivedEvents = Event::with(['competitions' => fn ($q) => $q->withCount('participants')])
            ->where('status', 'archived')
            ->latest('end_date')
            ->get()
            ->map(function ($event) {
                $participants = Participant::with('competition:id,name')
                    ->whereHas('competition', fn ($q) => $q->where('event_id', $event->id))
                    ->orderBy('class')
                    ->orderBy('full_name')
                    ->get(['id', 'competition_id', 'registration_number', 'full_name', 'class', 'team_name', 'verification_status']);

                return [
                    'id' => $event->id,
                    'name' => $event->name,
                    'slug' => $event->slug,
                    'description' => $event->description,
                    'location' => $event->location,
                    'start_date' => $event->start_date?->format('Y-m-d'),
                    'end_date' => $event->end_date?->format('Y-m-d'),
                    'period_year' => $event->period_year,
                    'competitions_count' => $event->competitions->count(),
                    'participants_count' => $participants->count(),
                    'competitions' => $event->competitions->map(fn ($c) => [
                        'id' => $c->id,
                        'name' => $c->name,
                        'competition_type' => $c->competition_type,
                        'participants_count' => $c->participants_count,
                    ]),
                    'participants' => $participants->map(fn ($p) => [
                        'id' => $p->id,
                        'registration_number' => $p->registration_number,
                        'full_name' => $p->full_name,
                        'class' => $p->class,
                        'team_name' => $p->team_name,
                        'competition_name' => $p->competition?->name ?? '-',
                        'verification_status' => $p->verification_status,
                    ]),
                ];
            });

        return Inertia::render('admin/Archive', [
            'archivedEvents' => $archivedEvents,
        ]);
    }

    public function destroy(Event $event): RedirectResponse
    {
        abort_if(
            $event->status !== 'archived',
            422,
            'Hanya kegiatan berstatus arsip yang dapat dihapus permanen.'
        );

        $filesToDelete = [];

        DB::transaction(function () use ($event, &$filesToDelete) {
            $name = $event->name;
            if ($event->poster) {
                $filesToDelete[] = $event->poster;
            }

            $event->competitions()->withTrashed()->each(function ($comp) use (&$filesToDelete) {
                if ($comp->poster) {
                    $filesToDelete[] = $comp->poster;
                }
                $comp->participants()->withTrashed()->forceDelete();
                $comp->registrationPeriods()->delete();
                $comp->forceDelete();
            });

            $event->announcements()->withTrashed()->each(function ($announcement) use (&$filesToDelete) {
                if ($announcement->image) {
                    $filesToDelete[] = $announcement->image;
                }
                $announcement->forceDelete();
            });

            $event->forceDelete();

            ActivityLogger::log('archive.deleted', "Menghapus permanen arsip kegiatan \"{$name}\" beserta data pesertanya");
        });

        foreach (array_unique($filesToDelete) as $path) {
            if (Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }
        }

        return back()->with('success', 'Arsip kegiatan berhasil dihapus permanen.');
    }
}
