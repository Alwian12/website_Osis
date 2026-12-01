<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Event;
use App\Models\Participant;
use App\Models\RegistrationReport;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportAnalyticsController extends Controller
{
    public function index(Request $request): Response
    {
        $eventId = $request->integer('event_id');

        $competitionIds = Competition::when($eventId, fn ($q) => $q->where('event_id', $eventId))
            ->pluck('id');

        $perCompetition = Competition::withCount('participants')
            ->when($eventId, fn ($q) => $q->where('event_id', $eventId))
            ->orderByDesc('participants_count')
            ->get(['id', 'name', 'quota', 'competition_type']);

        $byClass = Participant::whereIn('competition_id', $competitionIds)
            ->select('class', DB::raw('COUNT(*) as total'))
            ->groupBy('class')
            ->orderByDesc('total')
            ->limit(12)
            ->get();

        $byStatus = Participant::whereIn('competition_id', $competitionIds)
            ->select('verification_status', DB::raw('COUNT(*) as total'))
            ->groupBy('verification_status')
            ->get();

        $timeline = collect(range(13, 0))->map(function ($daysAgo) use ($competitionIds) {
            $date = Carbon::now()->subDays($daysAgo);

            return [
                'date' => $date->translatedFormat('d M'),
                'total' => Participant::whereIn('competition_id', $competitionIds)
                    ->whereDate('registered_at', $date->toDateString())
                    ->count(),
            ];
        });

        $reportsSummary = RegistrationReport::select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')
            ->get();

        $eventRecap = Event::withCount(['competitions', 'announcements'])
            ->get()
            ->map(function ($ev) {
                $pCount = Participant::whereHas('competition', fn ($q) => $q->where('event_id', $ev->id))->count();

                return [
                    'id' => $ev->id,
                    'name' => $ev->name,
                    'period_year' => $ev->period_year,
                    'status' => $ev->status,
                    'competitions_count' => $ev->competitions_count,
                    'participants_count' => $pCount,
                ];
            });

        return Inertia::render('admin/Analytics', [
            'events' => Event::orderByDesc('start_date')->get(['id', 'name', 'period_year']),
            'competitions' => Competition::orderBy('name')->get(['id', 'event_id', 'name']),
            'filters' => $request->only(['event_id']),
            'perCompetition' => $perCompetition,
            'byClass' => $byClass,
            'byStatus' => $byStatus,
            'timeline' => $timeline,
            'reportsSummary' => $reportsSummary,
            'eventRecap' => $eventRecap,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $format = $request->string('format', 'csv')->toString();
        $competitionId = $request->integer('competition_id');
        $eventId = $request->integer('event_id');
        $status = $request->string('verification_status')->toString();

        $participants = Participant::with(['competition:id,name,event_id', 'competition.event:id,name'])
            ->when($competitionId, fn ($q) => $q->where('competition_id', $competitionId))
            ->when($eventId, fn ($q) => $q->whereHas('competition', fn ($c) => $c->where('event_id', $eventId)))
            ->when($status, fn ($q) => $q->where('verification_status', $status))
            ->orderBy('competition_id')
            ->orderBy('full_name')
            ->get();

        $timestamp = Carbon::now()->format('Ymd_His');

        ActivityLogger::log('report.exported', "Mengekspor data peserta ({$participants->count()} baris, format: ".strtoupper($format).')');

        $headersRow = [
            'No',
            'Nomor Pendaftaran',
            'Nama Lengkap',
            'Kelas',
            'Nama Tim',
            'Kegiatan',
            'Cabang Lomba',
            'Status Verifikasi',
            'Tampil Publik',
            'Tanggal Daftar',
            'Catatan Internal',
        ];

        $rows = $participants->values()->map(fn ($p, $i) => [
            $i + 1,
            $p->registration_number,
            $p->full_name,
            $p->class,
            $p->team_name ?? '-',
            $p->competition?->event?->name ?? '-',
            $p->competition?->name ?? '-',
            $p->verification_status,
            $p->public_visibility ? 'Ya' : 'Tidak',
            $p->registered_at?->format('Y-m-d H:i') ?? '-',
            $p->notes ?? '-',
        ]);

        if ($format === 'xlsx') {
            $filename = "peserta_osis_{$timestamp}.xlsx";

            return response()->streamDownload(function () use ($headersRow, $rows) {
                $baseTemp = tempnam(sys_get_temp_dir(), 'osis_xlsx_');
                $tempFile = $baseTemp.'.xlsx';
                @unlink($baseTemp);
                try {
                    $writer = new XlsxWriter();
                    $writer->openToFile($tempFile);
                    $writer->addRow(Row::fromValues($headersRow));
                    foreach ($rows as $r) {
                        $writer->addRow(Row::fromValues(\App\Support\CsvSanitizer::row($r)));
                    }
                    $writer->close();

                    readfile($tempFile);
                } finally {
                    @unlink($tempFile);
                }
            }, $filename, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ]);
        }

        $filename = "peserta_osis_{$timestamp}.csv";

        return response()->streamDownload(function () use ($headersRow, $rows) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM for Excel compatibility
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $headersRow);
            foreach ($rows as $r) {
                fputcsv($out, \App\Support\CsvSanitizer::row($r));
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}

