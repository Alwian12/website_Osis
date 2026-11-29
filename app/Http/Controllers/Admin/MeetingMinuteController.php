<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MeetingMinute;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MeetingMinuteController extends Controller
{
    public function index(Request $request): Response
    {
        $query = MeetingMinute::with(['period:id,name', 'creator:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('agenda', 'like', "%{$search}%")
                    ->orWhere('decisions', 'like', "%{$search}%");
            });
        }

        return Inertia::render('admin/MeetingMinutes', [
            'minutes' => $query->latest('meeting_date')->latest('id')->paginate(12)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'filters' => $request->only(['search']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'meeting_date' => ['required', 'date'],
            'location' => ['nullable', 'string', 'max:180'],
            'leader_name' => ['nullable', 'string', 'max:150'],
            'attendees_count' => ['required', 'integer', 'min:0', 'max:500'],
            'attendees_list' => ['nullable', 'string'],
            'agenda' => ['required', 'string'],
            'decisions' => ['required', 'string'],
            'follow_up' => ['nullable', 'string'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
        ]);

        $minute = MeetingMinute::create([
            ...$validated,
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('meeting_minute.created', "Mencatat notulen rapat \"{$minute->title}\"", $minute);

        return back()->with('success', 'Notulen rapat berhasil disimpan.');
    }

    public function update(Request $request, MeetingMinute $meetingMinute): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'meeting_date' => ['required', 'date'],
            'location' => ['nullable', 'string', 'max:180'],
            'leader_name' => ['nullable', 'string', 'max:150'],
            'attendees_count' => ['required', 'integer', 'min:0', 'max:500'],
            'attendees_list' => ['nullable', 'string'],
            'agenda' => ['required', 'string'],
            'decisions' => ['required', 'string'],
            'follow_up' => ['nullable', 'string'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
        ]);

        $meetingMinute->update([
            ...$validated,
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
        ]);

        ActivityLogger::log('meeting_minute.updated', "Memperbarui notulen rapat \"{$meetingMinute->title}\"", $meetingMinute);

        return back()->with('success', 'Notulen rapat diperbarui.');
    }

    public function destroy(MeetingMinute $meetingMinute): RedirectResponse
    {
        $title = $meetingMinute->title;
        $meetingMinute->delete();
        ActivityLogger::log('meeting_minute.deleted', "Menghapus notulen rapat \"{$title}\"");

        return back()->with('success', 'Notulen rapat dihapus.');
    }
}

