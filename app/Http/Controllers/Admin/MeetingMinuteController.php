<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MeetingAttendance;
use App\Models\MeetingMinute;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MeetingMinuteController extends Controller
{
    public function index(Request $request): Response
    {
        $query = MeetingMinute::with([
            'period:id,name',
            'creator:id,name',
            'pembinaReviewer:id,name',
            'attendances:id,meeting_minute_id,officer_profile_id,status,note',
        ]);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('agenda', 'like', "%{$search}%")
                    ->orWhere('decisions', 'like', "%{$search}%");
            });
        }

        $currentPeriodId = OrganizationPeriod::where('is_current', true)->value('id');
        $officers = OfficerProfile::with('division:id,name')
            ->where('is_public', true)
            ->when($currentPeriodId, fn ($q) => $q->where('period_id', $currentPeriodId))
            ->orderBy('sort_order')
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'position_title', 'class_name', 'division_id']);

        $allAttendance = MeetingAttendance::select('officer_profile_id', 'status')
            ->get()
            ->groupBy('officer_profile_id');

        $attendanceSummary = $officers->map(function ($officer) use ($allAttendance) {
            $records = $allAttendance->get($officer->id, collect());
            $total = $records->count();
            $hadir = $records->where('status', 'hadir')->count();
            $izin = $records->where('status', 'izin')->count();
            $sakit = $records->where('status', 'sakit')->count();
            $alfa = $records->where('status', 'alfa')->count();

            return [
                'officer_profile_id' => $officer->id,
                'full_name' => $officer->full_name,
                'position_title' => $officer->position_title,
                'class_name' => $officer->class_name,
                'division_name' => $officer->division?->name ?? 'Pengurus Inti',
                'total' => $total,
                'hadir' => $hadir,
                'izin' => $izin,
                'sakit' => $sakit,
                'alfa' => $alfa,
                'rate' => $total > 0 ? (int) round(($hadir / $total) * 100) : null,
            ];
        })->values();

        return Inertia::render('admin/MeetingMinutes', [
            'minutes' => $query->latest('meeting_date')->latest('id')->paginate(12)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'officers' => $officers->map(fn ($o) => [
                'id' => $o->id,
                'full_name' => $o->full_name,
                'position_title' => $o->position_title,
                'class_name' => $o->class_name,
                'division_name' => $o->division?->name ?? 'Pengurus Inti',
            ])->values(),
            'attendanceSummary' => $attendanceSummary,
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

    public function saveAttendance(Request $request, MeetingMinute $meetingMinute): RedirectResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.officer_profile_id' => ['required', 'exists:officer_profiles,id'],
            'items.*.status' => ['required', Rule::in(array_keys(MeetingAttendance::STATUSES))],
            'items.*.note' => ['nullable', 'string', 'max:255'],
        ]);

        $adminId = $request->user()->id;

        DB::transaction(function () use ($validated, $meetingMinute, $adminId) {
            $hadirCount = 0;
            foreach ($validated['items'] as $item) {
                if ($item['status'] === 'hadir') {
                    $hadirCount++;
                }
                MeetingAttendance::updateOrCreate(
                    [
                        'meeting_minute_id' => $meetingMinute->id,
                        'officer_profile_id' => $item['officer_profile_id'],
                    ],
                    [
                        'status' => $item['status'],
                        'note' => ! empty($item['note']) ? $item['note'] : null,
                        'recorded_by' => $adminId,
                    ]
                );
            }

            $meetingMinute->update(['attendees_count' => $hadirCount]);
        });

        ActivityLogger::log('meeting_minute.attendance_saved', "Menyimpan presensi pengurus rapat \"{$meetingMinute->title}\"", $meetingMinute);

        return back()->with('success', "Daftar hadir rapat \"{$meetingMinute->title}\" berhasil disimpan.");
    }

    public function pembinaReview(Request $request, MeetingMinute $meetingMinute): RedirectResponse
    {
        $validated = $request->validate([
            'pembina_status' => ['required', 'in:approved,revision,noted'],
            'pembina_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $meetingMinute->update([
            'pembina_status' => $validated['pembina_status'],
            'pembina_note' => $validated['pembina_note'] ?? null,
            'pembina_reviewed_at' => now(),
            'pembina_reviewed_by' => $request->user()->id,
        ]);

        ActivityLogger::log(
            'meeting_minute.pembina_reviewed',
            "Pembina memberikan disposisi ({$validated['pembina_status']}) pada notulen \"{$meetingMinute->title}\"",
            $meetingMinute
        );

        return back()->with('success', 'Disposisi Pembina pada notulen rapat berhasil disimpan.');
    }

    public function destroy(MeetingMinute $meetingMinute): RedirectResponse
    {
        $title = $meetingMinute->title;
        $meetingMinute->delete();
        ActivityLogger::log('meeting_minute.deleted', "Menghapus notulen rapat \"{$title}\"");

        return back()->with('success', 'Notulen rapat dihapus.');
    }
}
