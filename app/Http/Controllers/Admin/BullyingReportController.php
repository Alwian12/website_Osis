<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\BullyingReport;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class BullyingReportController extends Controller
{
    public function index(Request $request): Response
    {
        $query = BullyingReport::with('handler:id,name,role')
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when(! $request->filled('status'), fn ($q) => $q->where('status', '!=', 'archived'))
            ->when($request->filled('urgency'), fn ($q) => $q->where('urgency', $request->string('urgency')))
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->string('category')))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search')->toString();
                $q->where(fn ($w) => $w
                    ->where('ticket_code', 'like', "%{$s}%")
                    ->orWhere('reporter_name', 'like', "%{$s}%")
                    ->orWhere('reported_person', 'like', "%{$s}%")
                    ->orWhere('chronology', 'like', "%{$s}%"));
            })
            ->orderByRaw("CASE urgency WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END")
            ->latest();

        $handlers = Admin::where('is_active', true)
            ->whereIn('role', ['guru_bk', 'pembina'])
            ->orderByRaw("CASE role WHEN 'guru_bk' THEN 1 ELSE 2 END")
            ->orderBy('name')
            ->get(['id', 'name', 'role', 'position_title']);

        return Inertia::render('admin/BullyingReports', [
            'reports' => $query->paginate(15)->withQueryString(),
            'filters' => $request->only(['status', 'urgency', 'category', 'search']),
            'categories' => BullyingReport::CATEGORIES,
            'statuses' => BullyingReport::STATUSES,
            'urgencies' => BullyingReport::URGENCIES,
            'handlers' => $handlers,
            'counts' => [
                'new' => BullyingReport::where('status', 'new')->count(),
                'urgent' => BullyingReport::whereIn('status', ['new', 'investigating', 'counseling'])->whereIn('urgency', ['urgent', 'high'])->count(),
                'investigating' => BullyingReport::where('status', 'investigating')->count(),
                'counseling' => BullyingReport::where('status', 'counseling')->count(),
                'resolved' => BullyingReport::where('status', 'resolved')->count(),
            ],
        ]);
    }

    public function logView(BullyingReport $bullyingReport): JsonResponse
    {
        ActivityLogger::log(
            'bullying.viewed',
            "Membuka detail rahasia pengaduan {$bullyingReport->ticket_code}",
            $bullyingReport
        );

        return response()->json(['ok' => true]);
    }

    public function update(Request $request, BullyingReport $bullyingReport): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(BullyingReport::STATUSES))],
            'urgency' => ['required', Rule::in(array_keys(BullyingReport::URGENCIES))],
            'handled_by' => [
                'nullable',
                Rule::exists('admins', 'id')
                    ->where('is_active', true)
                    ->whereIn('role', ['guru_bk', 'pembina', 'super_admin']),
            ],
            'bk_response' => ['nullable', 'string', 'max:2000'],
            'internal_notes' => ['nullable', 'string', 'max:4000'],
        ]);

        $assignedId = ! empty($validated['handled_by']) ? (int) $validated['handled_by'] : $request->user()->id;

        $oldStatus = $bullyingReport->status;
        $bullyingReport->update([
            'status' => $validated['status'],
            'urgency' => $validated['urgency'],
            'bk_response' => $validated['bk_response'] ?? null,
            'internal_notes' => $validated['internal_notes'] ?? null,
            'handled_by' => $assignedId,
        ]);

        ActivityLogger::log(
            'bullying.updated',
            "Memperbarui penanganan pengaduan {$bullyingReport->ticket_code} ({$oldStatus} -> {$validated['status']})",
            $bullyingReport
        );

        return back()->with('success', "Penanganan laporan {$bullyingReport->ticket_code} berhasil diperbarui.");
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $rows = BullyingReport::with('handler:id,name,role')
            ->latest()
            ->get();

        ActivityLogger::log('bullying.exported', 'Mengekspor rekap anonim laporan perundungan (CSV)');

        $filename = 'rekap-anonim-pengaduan-bullying-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Kode Tiket', 'Tanggal Lapor', 'Peran Pelapor', 'Kategori', 'Urgensi', 'Status', 'Lokasi', 'Tanggal Kejadian', 'Guru BK / Penanggung Jawab']);

            foreach ($rows as $r) {
                fputcsv($out, \App\Support\CsvSanitizer::row([
                    $r->ticket_code,
                    $r->created_at?->format('Y-m-d H:i') ?? '',
                    $r->reporter_role === 'korban' ? 'Korban' : 'Saksi',
                    $r->category,
                    BullyingReport::URGENCIES[$r->urgency] ?? $r->urgency,
                    BullyingReport::STATUSES[$r->status] ?? $r->status,
                    $r->incident_location ?: '-',
                    $r->incident_date?->format('Y-m-d') ?? '-',
                    $r->handler?->name ?: 'Belum Ditugaskan',
                ]));
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function downloadEvidence(BullyingReport $bullyingReport): StreamedResponse
    {
        if (! $bullyingReport->evidence_path || ! Storage::disk('local')->exists($bullyingReport->evidence_path)) {
            abort(404, 'Lampiran bukti tidak ditemukan.');
        }

        ActivityLogger::log(
            'bullying.evidence_downloaded',
            "Mengunduh lampiran bukti pengaduan {$bullyingReport->ticket_code}",
            $bullyingReport
        );

        return Storage::disk('local')->download(
            $bullyingReport->evidence_path,
            $bullyingReport->evidence_name ?: basename($bullyingReport->evidence_path)
        );
    }

    public function destroy(BullyingReport $bullyingReport): RedirectResponse
    {
        $code = $bullyingReport->ticket_code;
        if ($bullyingReport->evidence_path && Storage::disk('local')->exists($bullyingReport->evidence_path)) {
            Storage::disk('local')->delete($bullyingReport->evidence_path);
        }

        $bullyingReport->delete();

        ActivityLogger::log('bullying.deleted', "Menghapus laporan pengaduan {$code}");

        return back()->with('success', "Laporan {$code} telah dihapus.");
    }
}

