<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Article;
use App\Models\BullyingReport;
use App\Models\Competition;
use App\Models\Event;
use App\Models\FinanceDue;
use App\Models\MediaGallery;
use App\Models\MeetingAttendance;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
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

        // Dedicated distinct workspace dashboards for Ketua Sekbid (Coordinator) vs Anggota Sekbid (Member)
        if (in_array($admin->role, ['ketua_bidang', 'anggota_bidang'], true)) {
            $isKetuaBidang = $admin->role === 'ketua_bidang';
            $currentPeriodId = OrganizationPeriod::where('is_current', true)->value('id');

            $officerProfile = OfficerProfile::with('division:id,name')
                ->where('admin_id', $admin->id)
                ->latest('id')
                ->first();

            $divisionId = $admin->division_id ?: $officerProfile?->division_id;

            $divisionPrograms = WorkProgram::where('division_id', $divisionId)
                ->latest()
                ->get(['id', 'name', 'status', 'progress_percent', 'is_public', 'target_date', 'pic_name', 'pembina_status', 'pembina_note']);

            $divisionGalleries = MediaGallery::with('uploader:id,name')
                ->whereHas('uploader', function ($q) use ($admin, $divisionId) {
                    if ($divisionId) {
                        $q->where('division_id', $divisionId);
                    } else {
                        $q->where('id', $admin->id);
                    }
                })
                ->latest()
                ->get(['id', 'title', 'category', 'image_path', 'is_public', 'activity_date', 'uploaded_by']);

            $divisionArticles = Article::with('author:id,name')
                ->whereHas('author', function ($q) use ($admin, $divisionId) {
                    if ($divisionId) {
                        $q->where('division_id', $divisionId);
                    } else {
                        $q->where('id', $admin->id);
                    }
                })
                ->latest()
                ->get(['id', 'title', 'category', 'status', 'author_id', 'created_at']);

            // Personal meeting attendance & monthly cash dues for this officer
            $myAttendanceRecords = $officerProfile
                ? MeetingAttendance::where('officer_profile_id', $officerProfile->id)->get(['status'])
                : collect();
            $myAttTotal = $myAttendanceRecords->count();
            $myAttHadir = $myAttendanceRecords->where('status', 'hadir')->count();

            $now = now();
            $myDue = $officerProfile
                ? FinanceDue::where('officer_profile_id', $officerProfile->id)
                    ->where('year', $now->year)
                    ->where('month', $now->month)
                    ->first(['status', 'amount', 'paid_at'])
                : null;

            $myUploads = $divisionGalleries->where('uploaded_by', $admin->id)->values();
            $myArticles = $divisionArticles->where('author_id', $admin->id)->values();

            $personalStats = [
                'my_uploads_total' => $myUploads->count(),
                'my_uploads_approved' => $myUploads->where('is_public', true)->count(),
                'my_uploads_pending' => $myUploads->where('is_public', false)->count(),
                'my_articles_total' => $myArticles->count(),
                'my_articles_published' => $myArticles->where('status', 'published')->count(),
                'my_articles_pending' => $myArticles->where('status', '!=', 'published')->count(),
                'attendance' => [
                    'hadir' => $myAttHadir,
                    'izin' => $myAttendanceRecords->where('status', 'izin')->count(),
                    'sakit' => $myAttendanceRecords->where('status', 'sakit')->count(),
                    'alfa' => $myAttendanceRecords->where('status', 'alfa')->count(),
                    'total' => $myAttTotal,
                    'rate' => $myAttTotal > 0 ? (int) round(($myAttHadir / $myAttTotal) * 100) : null,
                ],
                'current_due' => [
                    'month_label' => $now->translatedFormat('F Y'),
                    'status' => $myDue?->status ?? 'unpaid',
                    'amount' => $myDue?->amount ?? 10000,
                ],
            ];

            // Exclusive Coordinator Panel for Ketua Sekbid: Monitor all team members in their division
            $teamMembers = [];
            $coordinator = null;

            if ($isKetuaBidang && $divisionId) {
                $profiles = OfficerProfile::where('division_id', $divisionId)
                    ->when($currentPeriodId, fn ($q) => $q->where('period_id', $currentPeriodId))
                    ->orderBy('sort_order')
                    ->orderBy('full_name')
                    ->get(['id', 'admin_id', 'full_name', 'position_title', 'class_name', 'photo', 'hobby', 'responsibilities']);

                $attByOfficer = MeetingAttendance::whereIn('officer_profile_id', $profiles->pluck('id'))
                    ->get(['officer_profile_id', 'status'])
                    ->groupBy('officer_profile_id');

                $uploadsByAdmin = $divisionGalleries->groupBy('uploaded_by');
                $articlesByAdmin = $divisionArticles->groupBy('author_id');

                $teamMembers = $profiles->map(function ($m) use ($attByOfficer, $uploadsByAdmin, $articlesByAdmin) {
                    $checklistCount = (int) (bool) $m->photo
                        + (int) (bool) $m->class_name
                        + (int) (bool) $m->hobby
                        + (int) (bool) $m->responsibilities;
                    $att = $attByOfficer->get($m->id, collect());
                    $attTotal = $att->count();
                    $attHadir = $att->where('status', 'hadir')->count();

                    return [
                        'id' => $m->id,
                        'full_name' => $m->full_name,
                        'position_title' => $m->position_title,
                        'class_name' => $m->class_name,
                        'photo' => $m->photo,
                        'profile_complete' => $checklistCount,
                        'uploads_count' => $m->admin_id ? $uploadsByAdmin->get($m->admin_id, collect())->count() : 0,
                        'articles_count' => $m->admin_id ? $articlesByAdmin->get($m->admin_id, collect())->count() : 0,
                        'attendance_hadir' => $attHadir,
                        'attendance_total' => $attTotal,
                        'attendance_rate' => $attTotal > 0 ? (int) round(($attHadir / $attTotal) * 100) : null,
                    ];
                })->values()->all();
            } elseif (! $isKetuaBidang && $divisionId) {
                $ketuaAdmin = Admin::where('division_id', $divisionId)
                    ->where('role', 'ketua_bidang')
                    ->where('is_active', true)
                    ->first(['id', 'name', 'position_title']);
                $ketuaProfile = $ketuaAdmin
                    ? OfficerProfile::where('admin_id', $ketuaAdmin->id)->latest('id')->first(['full_name', 'position_title', 'class_name', 'photo'])
                    : null;

                if ($ketuaAdmin || $ketuaProfile) {
                    $coordinator = [
                        'full_name' => $ketuaProfile?->full_name ?? $ketuaAdmin?->name,
                        'position_title' => $ketuaProfile?->position_title ?? $ketuaAdmin?->position_title ?? 'Ketua Seksi Bidang',
                        'class_name' => $ketuaProfile?->class_name,
                        'photo' => $ketuaProfile?->photo,
                    ];
                }
            }

            return Inertia::render('admin/SekbidDashboard', [
                'divisionName' => $admin->division?->name ?? $officerProfile?->division?->name ?? 'Seksi Bidang OSIS',
                'isKetuaBidang' => $isKetuaBidang,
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
                    'avg_progress' => $divisionPrograms->count() > 0
                        ? (int) round($divisionPrograms->avg('progress_percent'))
                        : 0,
                ],
                'recentPrograms' => $divisionPrograms->take(6)->values(),
                'galleryStats' => [
                    'total' => $divisionGalleries->count(),
                    'approved' => $divisionGalleries->where('is_public', true)->count(),
                    'pending' => $divisionGalleries->where('is_public', false)->count(),
                ],
                'recentGalleries' => ($isKetuaBidang ? $divisionGalleries : $myUploads)->take(6)->values(),
                'articleStats' => [
                    'total' => $divisionArticles->count(),
                    'published' => $divisionArticles->where('status', 'published')->count(),
                    'pending' => $divisionArticles->where('status', '!=', 'published')->count(),
                ],
                'recentArticles' => ($isKetuaBidang ? $divisionArticles : $myArticles)->take(5)->values(),
                'personalStats' => $personalStats,
                'teamMembers' => $teamMembers,
                'coordinator' => $coordinator,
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
            ? ActivityLog::with('admin:id,name,role')
                ->when(! $admin->canAccessBullying(), fn ($q) => $q->where('activity_type', 'not like', 'bullying.%'))
                ->latest()
                ->limit(8)
                ->get()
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

