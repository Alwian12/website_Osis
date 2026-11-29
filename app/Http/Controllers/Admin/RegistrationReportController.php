<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Participant;
use App\Models\RegistrationReport;
use App\Models\ReportUpdate;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class RegistrationReportController extends Controller
{
    public function index(Request $request): Response
    {
        $query = RegistrationReport::with(['competition:id,name', 'updates.admin:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('report_number', 'like', "%{$search}%")
                    ->orWhere('reporter_name', 'like', "%{$search}%")
                    ->orWhere('participant_reference', 'like', "%{$search}%")
                    ->orWhere('reporter_class', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        if ($type = $request->string('report_type')->toString()) {
            $query->where('report_type', $type);
        }

        return Inertia::render('admin/Reports', [
            'reports' => $query->latest()->paginate(12)->withQueryString(),
            'counts' => [
                'all' => RegistrationReport::count(),
                'new' => RegistrationReport::where('status', 'new')->count(),
                'under_review' => RegistrationReport::where('status', 'under_review')->count(),
                'awaiting_info' => RegistrationReport::where('status', 'awaiting_info')->count(),
                'resolved' => RegistrationReport::where('status', 'resolved')->count(),
            ],
            'filters' => $request->only(['search', 'status', 'report_type']),
        ]);
    }

    public function show(RegistrationReport $report): Response
    {
        $report->load(['competition:id,name,event_id', 'updates.admin:id,name,role']);

        $relatedParticipants = collect();
        if ($report->competition_id) {
            $q = Participant::where('competition_id', $report->competition_id);
            if ($report->participant_reference) {
                $q->where(function ($sub) use ($report) {
                    $sub->where('full_name', 'like', "%{$report->participant_reference}%")
                        ->orWhere('team_name', 'like', "%{$report->participant_reference}%")
                        ->orWhere('class', 'like', "%{$report->reporter_class}%");
                });
            }
            $relatedParticipants = $q->limit(10)->get();
        }

        return Inertia::render('admin/ReportDetail', [
            'report' => $report,
            'relatedParticipants' => $relatedParticipants,
        ]);
    }

    public function updateStatus(Request $request, RegistrationReport $report): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:new,under_review,awaiting_info,resolved,rejected'],
            'note' => ['required', 'string', 'min:3'],
        ]);

        DB::transaction(function () use ($request, $report, $validated) {
            $oldStatus = $report->status;

            $report->update([
                'status' => $validated['status'],
            ]);

            ReportUpdate::create([
                'report_id' => $report->id,
                'admin_id' => $request->user()->id,
                'note' => $validated['note'],
                'status' => $validated['status'],
            ]);

            ActivityLogger::log(
                'report.updated',
                "Menangani laporan {$report->report_number} (status: {$validated['status']})",
                $report,
                ['status' => $oldStatus],
                ['status' => $validated['status'], 'note' => $validated['note']]
            );
        });

        return back()->with('success', "Status laporan {$report->report_number} berhasil diperbarui.");
    }

    public function destroy(RegistrationReport $report): RedirectResponse
    {
        DB::transaction(function () use ($report) {
            $number = $report->report_number;
            $report->delete();
            ActivityLogger::log('report.deleted', "Menghapus laporan kesalahan {$number}");
        });

        return back()->with('success', 'Laporan kesalahan berhasil dihapus.');
    }

    public function cleanup(): RedirectResponse
    {
        $deletedCount = DB::transaction(function () {
            $count = RegistrationReport::whereIn('status', ['resolved', 'rejected'])->delete();
            if ($count > 0) {
                ActivityLogger::log('report.cleaned', "Membersihkan {$count} laporan kesalahan berstatus Selesai/Ditolak");
            }

            return $count;
        });

        return back()->with(
            'success',
            $deletedCount > 0
                ? "{$deletedCount} laporan yang sudah selesai/ditolak berhasil dibersihkan."
                : 'Tidak ada laporan berstatus Selesai/Ditolak untuk dibersihkan.'
        );
    }
}

