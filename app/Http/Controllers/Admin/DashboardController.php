<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\BullyingReport;
use App\Models\Competition;
use App\Models\Event;
use App\Models\MediaGallery;
use App\Models\OfficerProfile;
use App\Models\Participant;
use App\Models\RegistrationReport;
use App\Models\WorkProgram;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $admin = $request->user();

        // Dedicated confidential workspace dashboard for Guru BK
        if ($admin->role === 'guru_bk') {
            $recentBullying = BullyingReport::with('handler:id,name')
                ->where('status', '!=', 'archived')
                ->orderByRaw("CASE urgency WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END")
                ->latest()
                ->limit(8)
                ->get(['id', 'ticket_code', 'reporter_role', 'reporter_name', 'reporter_class', 'category', 'urgency', 'status', 'created_at', 'handled_by']);

            return Inertia::render('admin/BkDashboard', [
                'stats' => [
                    'total_active' => BullyingReport::where('status', '!=', 'archived')->count(),
                    'new' => BullyingReport::where('status', 'new')->count(),
                    'urgent' => BullyingReport::whereIn('status', ['new', 'investigating', 'counseling'])->whereIn('urgency', ['urgent', 'high'])->count(),
                    'counseling' => BullyingReport::whereIn('status', ['investigating', 'counseling'])->count(),
                    'resolved' => BullyingReport::where('status', 'resolved')->count(),
                ],
                'recentReports' => $recentBullying,
            ]);
        }

        // Dedicated clean workspace dashboard for Ketua Sekbid & Anggota Sekbid
        if (in_array($admin->role, ['ketua_bidang', 'anggota_bidang'], true)) {
            $officerProfile = OfficerProfile::with('division:id,name')
                ->where('admin_id', $admin->id)
                ->latest('id')
                ->first();

            $divisionPrograms = WorkProgram::where('division_id', $admin->division_id)
                ->latest()
                ->get(['id', 'name', 'status', 'progress_percent', 'is_public', 'target_date']);

            $divisionGalleries = MediaGallery::with('uploader:id,name')
                ->whereHas('uploader', function ($q) use ($admin) {
                    if ($admin->division_id) {
                        $q->where('division_id', $admin->division_id);
                    } else {
                        $q->where('id', $admin->id);
                    }
                })
                ->latest()
                ->limit(6)
                ->get(['id', 'title', 'category', 'image_path', 'is_public', 'activity_date', 'uploaded_by']);

            return Inertia::render('admin/SekbidDashboard', [
                'divisionName' => $admin->division?->name ?? $officerProfile?->division?->name ?? 'Seksi Bidang OSIS',
                'isKetuaBidang' => $admin->role === 'ketua_bidang',
                'officerProfile' => $officerProfile ? [
                    'full_name' => $officerProfile->full_name,
                    'position_title' => $officerProfile->position_title,
                    'class_name' => $officerProfile->class_name,
                    'hobby' => $officerProfile->hobby,
                    'responsibilities' => $officerProfile->responsibilities,
                    'photo' => $officerProfile->photo,
                ] : null,
                'programStats' => [
                    'total' => $divisionPrograms->count(),
                    'approved' => $divisionPrograms->where('is_public', true)->count(),
                    'pending' => $divisionPrograms->where('is_public', false)->count(),
                ],
                'recentPrograms' => $divisionPrograms->take(5)->values(),
                'galleryStats' => [
                    'total' => $divisionGalleries->count(),
                    'approved' => $divisionGalleries->where('is_public', true)->count(),
                    'pending' => $divisionGalleries->where('is_public', false)->count(),
                ],
                'recentGalleries' => $divisionGalleries,
            ]);
        }

        $totalEvents = Event::count();
        $activeEvents = Event::where('is_active', true)->where('status', '!=', 'archived')->count();
        $totalCompetitions = Competition::where('publication_status', '!=', 'archived')->count();
        $totalParticipants = Participant::count();
        $acceptedParticipants = Participant::where('verification_status', 'accepted')->count();
        $pendingParticipants = Participant::whereIn('verification_status', ['pending_verification', 'under_review'])->count();
        $revisionParticipants = Participant::where('verification_status', 'needs_revision')->count();
        $openReports = RegistrationReport::whereIn('status', ['new', 'under_review', 'awaiting_info'])->count();

        $competitionsWithPeriod = Competition::with(['event:id,name', 'latestRegistrationPeriod'])
            ->withCount('participants')
            ->where('publication_status', 'published')
            ->get();

        $activeRegistrationCompetitions = $competitionsWithPeriod
            ->filter(fn ($c) => $c->latestRegistrationPeriod?->effective_status === 'open')
            ->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'event_name' => $c->event?->name,
                'participants_count' => $c->participants_count,
                'quota' => $c->latestRegistrationPeriod?->quota ?? $c->quota,
                'end_at' => $c->latestRegistrationPeriod?->end_at?->toIso8601String(),
            ])
            ->values();

        // 7-day registration trend
        $trend = collect(range(6, 0))->map(function ($daysAgo) {
            $date = Carbon::now()->subDays($daysAgo);
            $count = Participant::whereDate('registered_at', $date->toDateString())->count();

            return [
                'date' => $date->translatedFormat('d M'),
                'peserta' => $count,
            ];
        });

        // Competition breakdown
        $competitionChart = Competition::withCount('participants')
            ->where('publication_status', '!=', 'archived')
            ->orderByDesc('participants_count')
            ->limit(6)
            ->get()
            ->map(fn ($c) => [
                'name' => $c->name,
                'peserta' => $c->participants_count,
                'kuota' => $c->quota,
            ]);

        $canViewLogs = $admin->isSuperAdmin() || $admin->can('activity_logs.view');
        $canViewSecretariat = $admin->isSuperAdmin() || $admin->can('secretariat.view');

        $recentActivities = $canViewLogs
            ? ActivityLog::with('admin:id,name,role')->latest()->limit(8)->get()
            : collect();

        $pendingReports = $canViewSecretariat
            ? RegistrationReport::with('competition:id,name')
                ->whereIn('status', ['new', 'under_review', 'awaiting_info'])
                ->latest()
                ->limit(5)
                ->get()
            : collect();

        $verificationQueue = $canViewSecretariat
            ? Participant::with('competition:id,name')
                ->whereIn('verification_status', ['pending_verification', 'under_review', 'needs_revision'])
                ->latest('registered_at')
                ->limit(6)
                ->get()
            : collect();

        return Inertia::render('admin/Dashboard', [
            'stats' => [
                'total_events' => $totalEvents,
                'active_events' => $activeEvents,
                'total_competitions' => $totalCompetitions,
                'total_participants' => $totalParticipants,
                'accepted_participants' => $acceptedParticipants,
                'pending_participants' => $pendingParticipants,
                'revision_participants' => $revisionParticipants,
                'open_reports' => $openReports,
                'active_registrations_count' => $activeRegistrationCompetitions->count(),
            ],
            'activeRegistrationCompetitions' => $activeRegistrationCompetitions,
            'registrationTrend' => $trend,
            'competitionChart' => $competitionChart,
            'recentActivities' => $recentActivities,
            'pendingReports' => $pendingReports,
            'verificationQueue' => $verificationQueue,
            'roleMode' => $admin->role,
        ]);
    }
}

