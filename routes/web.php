<?php

use App\Http\Controllers\Admin\AccountManagementController;
use App\Http\Controllers\Admin\AccountSettingsController;
use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\ArchiveController;
use App\Http\Controllers\Admin\ArticleController;
use App\Http\Controllers\Admin\AspirationController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BullyingReportController;
use App\Http\Controllers\Admin\ClassMatrixController;
use App\Http\Controllers\Admin\CompetitionController;
use App\Http\Controllers\Admin\CorrespondenceController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\DocumentController;
use App\Http\Controllers\Admin\EventController;
use App\Http\Controllers\Admin\ExtracurricularController;
use App\Http\Controllers\Admin\FinanceController;
use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\Admin\MeetingMinuteController;
use App\Http\Controllers\Admin\OrganizationProfileController;
use App\Http\Controllers\Admin\OrganizationStructureController;
use App\Http\Controllers\Admin\ParticipantController;
use App\Http\Controllers\Admin\PollController;
use App\Http\Controllers\Admin\RegistrationPeriodController;
use App\Http\Controllers\Admin\RegistrationReportController;
use App\Http\Controllers\Admin\ReportAnalyticsController;
use App\Http\Controllers\Admin\WorkProgramController;
use App\Http\Controllers\PublicPortal\AnnouncementPublicController;
use App\Http\Controllers\PublicPortal\AspirationPublicController;
use App\Http\Controllers\PublicPortal\BullyingPublicController;
use App\Http\Controllers\PublicPortal\CompetitionPublicController;
use App\Http\Controllers\PublicPortal\EventPublicController;
use App\Http\Controllers\PublicPortal\ExtracurricularPublicController;
use App\Http\Controllers\PublicPortal\HomeController;
use App\Http\Controllers\PublicPortal\OrganizationPublicController;
use App\Http\Controllers\PublicPortal\ParticipantPublicController;
use App\Http\Controllers\PublicPortal\PeriodPublicController;
use App\Http\Controllers\PublicPortal\PollPublicController;
use App\Http\Controllers\PublicPortal\PublicSearchController;
use App\Http\Controllers\PublicPortal\ReportPublicController;
use Illuminate\Support\Facades\Route;

// =====================================================================
// WEBSITE PUBLIK OSIS SMK NEGERI 1 AIR PUTIH (Tanpa Login)
// =====================================================================
Route::get('/sitemap.xml', [HomeController::class, 'sitemap'])->name('public.sitemap');

Route::get('/', [HomeController::class, 'index'])->name('public.home');

// Profil, Struktur, Program Kerja, Berita, Dokumentasi, Dokumen Publik, Aspirasi, Pengaduan Bullying, Kontak
Route::get('/profil', [OrganizationPublicController::class, 'profile'])->name('public.profile');
Route::get('/struktur', [OrganizationPublicController::class, 'structure'])->name('public.structure');
Route::get('/program-kerja', [OrganizationPublicController::class, 'programs'])->name('public.programs');
Route::get('/kalender', [OrganizationPublicController::class, 'calendar'])->name('public.calendar');
Route::get('/ekstrakurikuler', [ExtracurricularPublicController::class, 'index'])->name('public.extracurriculars');
Route::get('/polling', [PollPublicController::class, 'index'])->name('public.polls');
Route::post('/polling/{poll}/vote', [PollPublicController::class, 'vote'])
    ->middleware('throttle:15,10')
    ->name('public.polls.vote');
Route::get('/cari', [PublicSearchController::class, 'search'])
    ->middleware('throttle:40,1')
    ->name('public.search');
Route::get('/berita', [OrganizationPublicController::class, 'articles'])->name('public.articles');
Route::get('/berita/{slug}', [OrganizationPublicController::class, 'articleDetail'])->name('public.articles.show');
Route::get('/dokumentasi', [OrganizationPublicController::class, 'galleries'])->name('public.galleries');
Route::get('/dokumen', [OrganizationPublicController::class, 'documents'])->name('public.documents');
Route::get('/dokumen/{document}/unduh', [OrganizationPublicController::class, 'downloadPublicDocument'])->name('public.documents.download');
Route::get('/aspirasi', [AspirationPublicController::class, 'create'])->name('public.aspirations.create');
Route::post('/aspirasi', [AspirationPublicController::class, 'store'])
    ->middleware('throttle:6,10')
    ->name('public.aspirations.store');
Route::get('/pengaduan-bullying', [BullyingPublicController::class, 'index'])->name('public.bullying.index');
Route::post('/pengaduan-bullying', [BullyingPublicController::class, 'store'])
    ->middleware('throttle:5,10')
    ->name('public.bullying.store');
Route::post('/pengaduan-bullying/cek', [BullyingPublicController::class, 'track'])
    ->middleware('throttle:10,5')
    ->name('public.bullying.track');
Route::get('/kontak', [OrganizationPublicController::class, 'contact'])->name('public.contact');

// Modul Perlombaan & Transparansi Peserta
Route::get('/kegiatan', [EventPublicController::class, 'index'])->name('public.events');
Route::get('/lomba', [CompetitionPublicController::class, 'index'])->name('public.competitions');
Route::get('/lomba/{slug}', [CompetitionPublicController::class, 'show'])->name('public.competitions.show');
Route::post('/lomba/{slug}/daftar', [CompetitionPublicController::class, 'register'])
    ->middleware('throttle:6,10')
    ->name('public.competitions.register');
Route::get('/periode-pendaftaran', [PeriodPublicController::class, 'index'])->name('public.periods');
Route::get('/peserta', [ParticipantPublicController::class, 'index'])->name('public.participants');
Route::get('/pengumuman', [AnnouncementPublicController::class, 'index'])->name('public.announcements');
Route::get('/pengumuman/{slug}', [AnnouncementPublicController::class, 'show'])->name('public.announcements.show');
Route::get('/lapor-kesalahan', [ReportPublicController::class, 'create'])->name('public.reports.create');
Route::post('/lapor-kesalahan', [ReportPublicController::class, 'store'])
    ->middleware('throttle:5,10')
    ->name('public.reports.store');

// =====================================================================
// 1 PINTU LOGIN PINTAR (Otomatis diarahkan ke portal masing-masing role)
// =====================================================================
Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
    Route::get('/admin/login', [AuthController::class, 'showLogin'])->name('admin.login');
    Route::post('/admin/login', [AuthController::class, 'login'])->name('admin.login.attempt');
});

// =====================================================================
// HELPER REGISTRASI MODUL PORTAL INTERNAL PER ROLE
// =====================================================================
$registerSharedSettings = function (): void {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/pengaturan', [AccountSettingsController::class, 'index'])->name('settings.index');
    Route::put('/pengaturan/profil', [AccountSettingsController::class, 'updateProfile'])->name('settings.profile');
    Route::post('/pengaturan/profil-struktur', [AccountSettingsController::class, 'updateOfficerProfile'])->name('settings.officer-profile');
    Route::put('/pengaturan/password', [AccountSettingsController::class, 'updatePassword'])->name('settings.password');
};

$registerBullyingModule = function (): void {
    Route::get('/pengaduan-bullying', [BullyingReportController::class, 'index'])
        ->middleware('perm:bullying.view')->name('bullying.index');
    Route::get('/pengaduan-bullying/ekspor', [BullyingReportController::class, 'exportCsv'])
        ->middleware('perm:bullying.view')->name('bullying.export');
    Route::post('/pengaduan-bullying/{bullyingReport}/log-view', [BullyingReportController::class, 'logView'])
        ->middleware('perm:bullying.view')->name('bullying.log-view');
    Route::get('/pengaduan-bullying/{bullyingReport}/bukti', [BullyingReportController::class, 'downloadEvidence'])
        ->middleware('perm:bullying.view')->name('bullying.evidence');
    Route::middleware('perm:bullying.manage')->group(function () {
        Route::put('/pengaduan-bullying/{bullyingReport}', [BullyingReportController::class, 'update'])->name('bullying.update');
        Route::delete('/pengaduan-bullying/{bullyingReport}', [BullyingReportController::class, 'destroy'])->name('bullying.destroy');
    });
};

$registerOsisFullModules = function (): void {
    // Akun & Role (hanya yang punya izin accounts.view / accounts.manage)
    Route::get('/akun', [AccountManagementController::class, 'index'])
        ->middleware('perm:accounts.view')->name('accounts.index');
    Route::middleware('perm:accounts.manage')->group(function () {
        Route::post('/akun', [AccountManagementController::class, 'store'])->name('accounts.store');
        Route::put('/akun/{account}', [AccountManagementController::class, 'update'])->name('accounts.update');
        Route::patch('/akun/{account}/toggle', [AccountManagementController::class, 'toggleActive'])->name('accounts.toggle');
    });

    // Organisasi: Profil, Struktur, Program Kerja
    Route::get('/profil-osis', [OrganizationProfileController::class, 'edit'])
        ->middleware('perm:organization.view')->name('org.profile.edit');
    Route::put('/profil-osis', [OrganizationProfileController::class, 'update'])
        ->middleware('perm:organization.manage')->name('org.profile.update');

    Route::get('/struktur-pengurus', [OrganizationStructureController::class, 'index'])
        ->middleware('perm:organization.view')->name('org.structure.index');
    Route::middleware('perm:organization.manage')->group(function () {
        Route::post('/struktur-pengurus/pengurus', [OrganizationStructureController::class, 'storeOfficer'])->name('org.officers.store');
        Route::post('/struktur-pengurus/pengurus/{officer}', [OrganizationStructureController::class, 'updateOfficer'])->name('org.officers.update');
        Route::delete('/struktur-pengurus/pengurus/{officer}', [OrganizationStructureController::class, 'destroyOfficer'])->name('org.officers.destroy');
        Route::post('/struktur-pengurus/pimpinan', [OrganizationStructureController::class, 'storeLeader'])->name('org.leaders.store');
        Route::post('/struktur-pengurus/pimpinan/{schoolLeader}', [OrganizationStructureController::class, 'updateLeader'])->name('org.leaders.update');
        Route::delete('/struktur-pengurus/pimpinan/{schoolLeader}', [OrganizationStructureController::class, 'destroyLeader'])->name('org.leaders.destroy');
        Route::post('/struktur-pengurus/divisi', [OrganizationStructureController::class, 'storeDivision'])->name('org.divisions.store');
        Route::post('/struktur-pengurus/periode', [OrganizationStructureController::class, 'storePeriod'])->name('org.periods.store');
    });

    Route::get('/program-kerja', [WorkProgramController::class, 'index'])
        ->middleware('perm:programs.view')->name('programs.index');
    Route::middleware('perm:programs.manage')->group(function () {
        Route::post('/program-kerja', [WorkProgramController::class, 'store'])->name('programs.store');
        Route::put('/program-kerja/{workProgram}', [WorkProgramController::class, 'update'])->name('programs.update');
        Route::delete('/program-kerja/{workProgram}', [WorkProgramController::class, 'destroy'])->name('programs.destroy');
    });
    Route::patch('/program-kerja/{workProgram}/disposisi', [WorkProgramController::class, 'pembinaReview'])
        ->middleware('perm:pembina.review')->name('programs.pembina-review');

    // Keuangan & Kas OSIS (Bendahara kelola penuh; Ketua, Sekretaris, Pembina pantau transparan)
    Route::middleware('perm:finance.view')->group(function () {
        Route::get('/keuangan', [FinanceController::class, 'index'])->name('finance.index');
        Route::get('/keuangan/ekspor', [FinanceController::class, 'exportCsv'])->name('finance.export');
        Route::get('/keuangan/{financeTransaction}/nota', [FinanceController::class, 'downloadReceipt'])->name('finance.receipt');
    });
    Route::middleware('perm:finance.manage')->group(function () {
        Route::post('/keuangan', [FinanceController::class, 'store'])->name('finance.store');
        Route::post('/keuangan/iuran', [FinanceController::class, 'saveDues'])->name('finance.dues.save');
        Route::post('/keuangan/{financeTransaction}', [FinanceController::class, 'update'])->name('finance.update');
        Route::delete('/keuangan/{financeTransaction}', [FinanceController::class, 'destroy'])->name('finance.destroy');
    });

    // Publikasi: Berita, Galeri, Dokumen
    Route::get('/berita', [ArticleController::class, 'index'])
        ->middleware('perm:articles.view')->name('articles.index');
    Route::middleware('perm:articles.create')->group(function () {
        Route::post('/berita', [ArticleController::class, 'store'])->name('articles.store');
        Route::post('/berita/{article}', [ArticleController::class, 'update'])->name('articles.update');
    });
    Route::patch('/berita/{article}/terbitkan', [ArticleController::class, 'publish'])
        ->middleware('perm:articles.publish')->name('articles.publish');
    Route::delete('/berita/{article}', [ArticleController::class, 'destroy'])
        ->middleware('perm:articles.publish')->name('articles.destroy');

    Route::get('/dokumentasi', [GalleryController::class, 'index'])
        ->middleware('perm:galleries.view')->name('galleries.index');
    Route::middleware('perm:galleries.manage')->group(function () {
        Route::post('/dokumentasi', [GalleryController::class, 'store'])->name('galleries.store');
        Route::delete('/dokumentasi/{gallery}', [GalleryController::class, 'destroy'])->name('galleries.destroy');
    });

    Route::get('/dokumen', [DocumentController::class, 'index'])
        ->middleware('perm:documents.view')->name('documents.index');
    Route::get('/dokumen/{document}/unduh', [DocumentController::class, 'download'])
        ->middleware('perm:documents.download')->name('documents.download');
    Route::post('/dokumen', [DocumentController::class, 'store'])
        ->middleware('perm:documents.upload')->name('documents.store');
    Route::delete('/dokumen/{document}', [DocumentController::class, 'destroy'])
        ->middleware('perm:documents.manage')->name('documents.destroy');

    // Kesekretariatan, Perlombaan, Surat, Notulen, Aspirasi
    Route::middleware('perm:secretariat.view')->group(function () {
        Route::get('/per-kelas', [ClassMatrixController::class, 'index'])->name('class-matrix.index');
        Route::get('/kegiatan', [EventController::class, 'index'])->name('events.index');
        Route::get('/lomba', [CompetitionController::class, 'index'])->name('competitions.index');
        Route::get('/periode', [RegistrationPeriodController::class, 'index'])->name('periods.index');
        Route::get('/peserta', [ParticipantController::class, 'index'])->name('participants.index');
        Route::get('/pengumuman', [AnnouncementController::class, 'index'])->name('announcements.index');
        Route::get('/laporan-kesalahan', [RegistrationReportController::class, 'index'])->name('reports.index');
        Route::get('/laporan-kesalahan/{report}', [RegistrationReportController::class, 'show'])->name('reports.show');
        Route::get('/statistik', [ReportAnalyticsController::class, 'index'])->name('analytics.index');
        Route::get('/arsip', [ArchiveController::class, 'index'])->name('archive.index');
        Route::get('/surat', [CorrespondenceController::class, 'index'])->name('correspondences.index');
        Route::get('/surat/{correspondence}/unduh', [CorrespondenceController::class, 'download'])->name('correspondences.download');
        Route::get('/notulen', [MeetingMinuteController::class, 'index'])->name('minutes.index');
        Route::get('/aspirasi', [AspirationController::class, 'index'])->name('aspirations.index');
        Route::get('/polling', [PollController::class, 'index'])->name('polls.index');
        Route::get('/ekstrakurikuler', [ExtracurricularController::class, 'index'])->name('extracurriculars.index');
    });

    Route::middleware('perm:reports.export')->group(function () {
        Route::get('/per-kelas/ekspor', [ClassMatrixController::class, 'exportMatrix'])->name('class-matrix.export');
        Route::get('/statistik/ekspor', [ReportAnalyticsController::class, 'export'])->name('analytics.export');
    });

    Route::get('/activity-log', [ActivityLogController::class, 'index'])
        ->middleware('perm:activity_logs.view')->name('logs.index');

    Route::middleware('sekretaris')->group(function () {
        Route::post('/per-kelas/daftar', [ClassMatrixController::class, 'quickRegister'])->name('class-matrix.register');
        Route::post('/per-kelas/master', [ClassMatrixController::class, 'storeClass'])->name('class-matrix.store-class');
        Route::put('/per-kelas/master/{schoolClass}', [ClassMatrixController::class, 'updateClass'])->name('class-matrix.update-class');
        Route::delete('/per-kelas/master/{schoolClass}', [ClassMatrixController::class, 'destroyClass'])->name('class-matrix.destroy-class');

        Route::post('/kegiatan', [EventController::class, 'store'])->name('events.store');
        Route::post('/kegiatan/{event}', [EventController::class, 'update'])->name('events.update');
        Route::delete('/kegiatan/{event}', [EventController::class, 'destroy'])->name('events.destroy');

        Route::post('/lomba', [CompetitionController::class, 'store'])->name('competitions.store');
        Route::post('/lomba/{competition}', [CompetitionController::class, 'update'])->name('competitions.update');
        Route::delete('/lomba/{competition}', [CompetitionController::class, 'destroy'])->name('competitions.destroy');

        Route::post('/periode', [RegistrationPeriodController::class, 'store'])->name('periods.store');
        Route::put('/periode/{registrationPeriod}', [RegistrationPeriodController::class, 'update'])->name('periods.update');
        Route::delete('/periode/{registrationPeriod}', [RegistrationPeriodController::class, 'destroy'])->name('periods.destroy');

        Route::post('/peserta', [ParticipantController::class, 'store'])->name('participants.store');
        Route::post('/peserta/bulk-status', [ParticipantController::class, 'bulkUpdateStatus'])->name('participants.bulk-status');
        Route::put('/peserta/{participant}', [ParticipantController::class, 'update'])->name('participants.update');
        Route::patch('/peserta/{participant}/status', [ParticipantController::class, 'updateStatus'])->name('participants.status');
        Route::delete('/peserta/{participant}', [ParticipantController::class, 'destroy'])->name('participants.destroy');

        Route::post('/pengumuman', [AnnouncementController::class, 'store'])->name('announcements.store');
        Route::post('/pengumuman/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
        Route::delete('/pengumuman/{announcement}', [AnnouncementController::class, 'destroy'])->name('announcements.destroy');

        Route::patch('/laporan-kesalahan/{report}/status', [RegistrationReportController::class, 'updateStatus'])->name('reports.status');
        Route::delete('/laporan-kesalahan/{report}', [RegistrationReportController::class, 'destroy'])->name('reports.destroy');
        Route::delete('/laporan-kesalahan-bersihkan', [RegistrationReportController::class, 'cleanup'])->name('reports.cleanup');

        Route::post('/surat', [CorrespondenceController::class, 'store'])->name('correspondences.store');
        Route::post('/surat/{correspondence}', [CorrespondenceController::class, 'update'])->name('correspondences.update');
        Route::delete('/surat/{correspondence}', [CorrespondenceController::class, 'destroy'])->name('correspondences.destroy');

        Route::post('/notulen', [MeetingMinuteController::class, 'store'])->name('minutes.store');
        Route::put('/notulen/{meetingMinute}', [MeetingMinuteController::class, 'update'])->name('minutes.update');
        Route::post('/notulen/{meetingMinute}/absensi', [MeetingMinuteController::class, 'saveAttendance'])->name('minutes.attendance');
        Route::delete('/notulen/{meetingMinute}', [MeetingMinuteController::class, 'destroy'])->name('minutes.destroy');

        Route::patch('/program-kerja/{workProgram}/approve', [WorkProgramController::class, 'approve'])->name('programs.approve');
        Route::patch('/dokumentasi/{gallery}/approve', [GalleryController::class, 'approve'])->name('galleries.approve');

        Route::put('/aspirasi/{aspiration}', [AspirationController::class, 'update'])->name('aspirations.update');
        Route::patch('/aspirasi/{aspiration}/arsip', [AspirationController::class, 'toggleArchive'])->name('aspirations.archive');
        Route::delete('/aspirasi/{aspiration}', [AspirationController::class, 'destroy'])->name('aspirations.destroy');

        Route::post('/polling', [PollController::class, 'store'])->name('polls.store');
        Route::patch('/polling/{poll}/toggle', [PollController::class, 'toggle'])->name('polls.toggle');
        Route::delete('/polling/{poll}', [PollController::class, 'destroy'])->name('polls.destroy');

        Route::post('/ekstrakurikuler', [ExtracurricularController::class, 'store'])->name('extracurriculars.store');
        Route::put('/ekstrakurikuler/{extracurricular}', [ExtracurricularController::class, 'update'])->name('extracurriculars.update');
        Route::delete('/ekstrakurikuler/{extracurricular}', [ExtracurricularController::class, 'destroy'])->name('extracurriculars.destroy');
    });

    Route::patch('/notulen/{meetingMinute}/disposisi', [MeetingMinuteController::class, 'pembinaReview'])
        ->middleware('perm:pembina.review')->name('minutes.pembina-review');

    Route::middleware('perm:archives.manage')->group(function () {
        Route::patch('/kegiatan/{event}/arsip', [EventController::class, 'archive'])->name('events.archive');
        Route::patch('/kegiatan/{event}/pulihkan', [EventController::class, 'restoreArchive'])->name('events.restore');
        Route::delete('/arsip/{event}', [ArchiveController::class, 'destroy'])->name('archive.destroy');
    });
};

// =====================================================================
// 7 PORTAL TERPISAH & TERKUNCI KETAT PER PERAN
// =====================================================================

// Redirect root URL tiap portal (/admin, /ketua, dll.) ke dashboard masing-masing (route:cache safe)
Route::redirect('/admin', '/admin/dashboard');
Route::redirect('/ketua', '/ketua/dashboard');
Route::redirect('/sekretaris', '/sekretaris/dashboard');
Route::redirect('/bendahara', '/bendahara/dashboard');
Route::redirect('/sekbid', '/sekbid/dashboard');
Route::redirect('/bk', '/bk/dashboard');
Route::redirect('/pembina', '/pembina/dashboard');

// 1. SUPER ADMIN (/admin/*) — Kontrol penuh + Teknis Bullying
Route::prefix('admin')->name('admin.')->middleware(['auth', 'active.admin', 'portal:admin'])->group(function () use ($registerSharedSettings, $registerOsisFullModules, $registerBullyingModule) {
    $registerSharedSettings();
    $registerOsisFullModules();
    $registerBullyingModule();
});

// 2. KETUA & WAKIL KETUA OSIS (/ketua/*) — Monitoring OSIS (TANPA Bullying)
Route::prefix('ketua')->name('ketua.')->middleware(['auth', 'active.admin', 'portal:ketua'])->group(function () use ($registerSharedSettings, $registerOsisFullModules) {
    $registerSharedSettings();
    $registerOsisFullModules();
});

// 3. SEKRETARIS UMUM, WAKIL 1 & 2 (/sekretaris/*) — Kesekretariatan & ACC (TANPA Bullying)
Route::prefix('sekretaris')->name('sekretaris.')->middleware(['auth', 'active.admin', 'portal:sekretaris'])->group(function () use ($registerSharedSettings, $registerOsisFullModules) {
    $registerSharedSettings();
    $registerOsisFullModules();
});

// 4. BENDAHARA UMUM, BENDAHARA 1 & 2 (/bendahara/*) — Monitoring OSIS (TANPA Bullying)
Route::prefix('bendahara')->name('bendahara.')->middleware(['auth', 'active.admin', 'portal:bendahara'])->group(function () use ($registerSharedSettings, $registerOsisFullModules) {
    $registerSharedSettings();
    $registerOsisFullModules();
});

// 5. KETUA & ANGGOTA SEKBID 1–6 (/sekbid/*) — Ruang Kerja Sekbid (Proker, Dokumentasi, Profil)
Route::prefix('sekbid')->name('sekbid.')->middleware(['auth', 'active.admin', 'portal:sekbid'])->group(function () use ($registerSharedSettings) {
    $registerSharedSettings();

    Route::get('/program-kerja', [WorkProgramController::class, 'index'])
        ->middleware('perm:programs.view')->name('programs.index');
    Route::middleware('perm:programs.manage')->group(function () {
        Route::post('/program-kerja', [WorkProgramController::class, 'store'])->name('programs.store');
        Route::put('/program-kerja/{workProgram}', [WorkProgramController::class, 'update'])->name('programs.update');
        Route::delete('/program-kerja/{workProgram}', [WorkProgramController::class, 'destroy'])->name('programs.destroy');
    });

    Route::get('/dokumentasi', [GalleryController::class, 'index'])
        ->middleware('perm:galleries.view')->name('galleries.index');
    Route::middleware('perm:galleries.manage')->group(function () {
        Route::post('/dokumentasi', [GalleryController::class, 'store'])->name('galleries.store');
        Route::delete('/dokumentasi/{gallery}', [GalleryController::class, 'destroy'])->name('galleries.destroy');
    });

    Route::get('/berita', [ArticleController::class, 'index'])
        ->middleware('perm:articles.view')->name('articles.index');
    Route::middleware('perm:articles.create')->group(function () {
        Route::post('/berita', [ArticleController::class, 'store'])->name('articles.store');
        Route::post('/berita/{article}', [ArticleController::class, 'update'])->name('articles.update');
    });

    // Transparansi Kas OSIS (Read-Only untuk Ketua & Anggota Sekbid)
    Route::middleware('perm:finance.view')->group(function () {
        Route::get('/keuangan', [FinanceController::class, 'index'])->name('finance.index');
        Route::get('/keuangan/ekspor', [FinanceController::class, 'exportCsv'])->name('finance.export');
        Route::get('/keuangan/{financeTransaction}/nota', [FinanceController::class, 'downloadReceipt'])->name('finance.receipt');
    });
});

// 6. GURU BK (/bk/*) — Ruang Khusus & Rahasia Pengaduan Bullying
Route::prefix('bk')->name('bk.')->middleware(['auth', 'active.admin', 'portal:bk'])->group(function () use ($registerSharedSettings, $registerBullyingModule) {
    $registerSharedSettings();
    $registerBullyingModule();
});

// 7. PEMBINA OSIS (/pembina/*) — Pengawasan OSIS + Pengaduan Bullying bersama Guru BK
Route::prefix('pembina')->name('pembina.')->middleware(['auth', 'active.admin', 'portal:pembina'])->group(function () use ($registerSharedSettings, $registerOsisFullModules, $registerBullyingModule) {
    $registerSharedSettings();
    $registerOsisFullModules();
    $registerBullyingModule();
});
