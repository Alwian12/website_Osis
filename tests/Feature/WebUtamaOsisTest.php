<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Article;
use App\Models\Aspiration;
use App\Models\BullyingReport;
use App\Models\Document;
use App\Models\Event;
use Database\Seeders\WebUtamaOsisSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WebUtamaOsisTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WebUtamaOsisSeeder::class);
    }

    public function test_all_new_public_portal_pages_are_accessible_without_login(): void
    {
        $article = Article::published()->firstOrFail();

        $this->get('/')->assertOk();
        $this->get('/profil')->assertOk();
        $this->get('/struktur')->assertOk();
        $this->get('/program-kerja')->assertOk();
        $this->get('/berita')->assertOk();
        $this->get("/berita/{$article->slug}")->assertOk();
        $this->get('/dokumentasi')->assertOk();
        $this->get('/dokumen')->assertOk();
        $this->get('/aspirasi')->assertOk();
        $this->get('/pengaduan-bullying')->assertOk();
        $this->get('/kontak')->assertOk();
    }

    public function test_super_admin_account_management_and_disabled_account_login_block(): void
    {
        $superAdmin = Admin::where('email', 'superadmin@osis.sch.id')->firstOrFail();
        $this->actingAs($superAdmin);

        $this->post('/admin/akun', [
            'name' => 'Budi Sekbid',
            'email' => 'budi.sekbid@osis.sch.id',
            'password' => 'password123',
            'role' => 'anggota_bidang',
            'position_title' => 'Anggota Sekbid 5',
            'is_active' => true,
        ])->assertRedirect();

        $officer = Admin::where('email', 'budi.sekbid@osis.sch.id')->firstOrFail();
        $this->assertTrue($officer->is_active);
        $this->assertTrue($officer->hasRole('anggota_bidang'));

        $this->patch("/admin/akun/{$officer->id}/toggle")->assertRedirect();
        $this->assertFalse($officer->fresh()->is_active);

        $this->post('/admin/logout');
        $this->post('/login', [
            'email' => 'budi.sekbid@osis.sch.id',
            'password' => 'password123',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_pembina_is_monitoring_read_only_on_osis_and_can_access_own_portal(): void
    {
        $pembina = Admin::where('email', 'pembina@osis.sch.id')->firstOrFail();
        $this->actingAs($pembina);

        // Pembina monitors OSIS via /pembina/*
        $this->get('/pembina/dashboard')->assertOk();
        $this->get('/pembina/akun')->assertOk();
        $this->get('/pembina/profil-osis')->assertOk();
        $this->get('/pembina/program-kerja')->assertOk();
        $this->get('/pembina/dokumen')->assertOk();
        $this->get('/pembina/activity-log')->assertOk();

        // Pembina cannot create accounts or mutate org profile
        $this->post('/pembina/akun', [
            'name' => 'Illegal',
            'email' => 'illegal@osis.sch.id',
            'password' => 'password123',
            'role' => 'ketua',
        ])->assertForbidden();

        $this->put('/pembina/profil-osis', [
            'school_name' => 'Test',
            'organization_name' => 'Test',
        ])->assertForbidden();
    }

    public function test_internal_document_cannot_be_downloaded_by_public_guests(): void
    {
        Storage::fake('local');

        $superAdmin = Admin::where('email', 'superadmin@osis.sch.id')->firstOrFail();
        $this->actingAs($superAdmin);

        $this->post('/admin/dokumen', [
            'title' => 'Laporan Keuangan Internal',
            'category' => 'keuangan',
            'access_level' => 'internal',
            'file' => UploadedFile::fake()->create('kas_internal.pdf', 100, 'application/pdf'),
        ])->assertRedirect();

        $this->post('/admin/dokumen', [
            'title' => 'AD ART Resmi Publik',
            'category' => 'ad_art',
            'access_level' => 'public',
            'file' => UploadedFile::fake()->create('ad_art.pdf', 100, 'application/pdf'),
        ])->assertRedirect();

        $internalDoc = Document::where('title', 'Laporan Keuangan Internal')->firstOrFail();
        $publicDoc = Document::where('title', 'AD ART Resmi Publik')->firstOrFail();

        // Authenticated Pembina CAN download internal doc via /pembina portal
        $pembina = Admin::where('email', 'pembina@osis.sch.id')->firstOrFail();
        $this->actingAs($pembina);
        $this->get("/pembina/dokumen/{$internalDoc->id}/unduh")->assertOk();

        // Public guest CANNOT download internal doc (403) but CAN download public doc (200)
        $this->post('/pembina/logout');
        $this->get("/dokumen/{$internalDoc->id}/unduh")->assertForbidden();
        $this->get("/dokumen/{$publicDoc->id}/unduh")->assertOk();

        // Soft-deleting a document must preserve its physical file on local disk
        $this->actingAs($superAdmin);
        $this->delete("/admin/dokumen/{$internalDoc->id}")->assertRedirect();
        $this->assertSoftDeleted('documents', ['id' => $internalDoc->id]);
        Storage::disk('local')->assertExists($internalDoc->file_path);
    }

    public function test_p0_security_guards_for_archive_and_secretariat_isolation(): void
    {
        $superAdmin = Admin::where('email', 'superadmin@osis.sch.id')->firstOrFail();

        $activeEvent = Event::create([
            'name' => 'PORSENI Aktif 2026',
            'slug' => 'porseni-aktif-2026',
            'period_year' => '2026/2027',
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-10',
            'status' => 'ongoing',
            'is_active' => true,
            'created_by' => $superAdmin->id,
        ]);

        // Active event cannot be force-deleted via archive destroy endpoint
        $this->actingAs($superAdmin);
        $this->delete("/admin/arsip/{$activeEvent->id}")->assertStatus(422);
        $this->assertDatabaseHas('events', ['id' => $activeEvent->id]);

        // Anggota Bidang is strictly isolated to /sekbid/*
        $anggota = Admin::create([
            'name' => 'Anggota Audit Test',
            'email' => 'anggota.audit@osis.sch.id',
            'password' => Hash::make('password123'),
            'role' => 'anggota_bidang',
            'is_active' => true,
        ]);
        $anggota->syncRoles(['anggota_bidang']);

        $this->actingAs($anggota);
        $this->get('/sekbid/dashboard')->assertOk();
        $this->get('/admin/per-kelas')->assertForbidden();
        $this->get('/sekretaris/per-kelas')->assertForbidden();
        $this->get('/sekretaris/statistik/ekspor')->assertForbidden();
        $this->get('/bk/pengaduan-bullying')->assertForbidden();
    }

    public function test_officer_can_login_with_full_name_case_insensitive_and_redirect_to_own_portal(): void
    {
        $officer = Admin::create([
            'name' => 'Nickyta Apriza',
            'email' => 'nickyta.test@osis.sch.id',
            'password' => Hash::make('osis2026'),
            'role' => 'wakil_ketua',
            'is_active' => true,
        ]);
        $officer->syncRoles(['wakil_ketua']);

        $this->post('/login', [
            'email' => 'nickyta apriza',
            'password' => 'osis2026',
        ])->assertRedirect('/ketua/dashboard');

        $this->assertAuthenticatedAs($officer);
    }

    public function test_sekretariat_letters_and_meeting_minutes_crud_with_rbac(): void
    {
        Storage::fake('local');

        $superAdmin = Admin::where('email', 'superadmin@osis.sch.id')->firstOrFail();
        $pembina = Admin::where('email', 'pembina@osis.sch.id')->firstOrFail();

        $this->actingAs($superAdmin);
        $this->post('/admin/surat', [
            'type' => 'outgoing',
            'letter_number' => '001/OSIS-SMKN1AP/XI/2026',
            'letter_date' => '2026-11-29',
            'subject' => 'Undangan Rapat Pleno OSIS',
            'sender_or_recipient' => 'Pembina OSIS',
            'category' => 'undangan',
            'status' => 'sent',
            'attachment' => UploadedFile::fake()->create('undangan.pdf', 50, 'application/pdf'),
        ])->assertRedirect();

        $this->post('/admin/notulen', [
            'title' => 'Rapat Pleno Perdana 2026',
            'meeting_date' => '2026-11-29',
            'location' => 'Ruang OSIS',
            'leader_name' => 'Rafa Aulia Lesmana',
            'attendees_count' => 45,
            'agenda' => 'Pembahasan program kerja 2026/2027',
            'decisions' => 'Seluruh Sekbid mengumpulkan proker minggu depan.',
        ])->assertRedirect();

        $this->assertDatabaseHas('correspondences', ['letter_number' => '001/OSIS-SMKN1AP/XI/2026']);
        $this->assertDatabaseHas('meeting_minutes', ['title' => 'Rapat Pleno Perdana 2026']);

        // Pembina can monitor via /pembina/* but cannot create
        $this->actingAs($pembina);
        $this->get('/pembina/surat')->assertOk();
        $this->get('/pembina/notulen')->assertOk();
        $this->post('/pembina/notulen', [
            'title' => 'Tidak Boleh',
            'meeting_date' => '2026-11-29',
            'attendees_count' => 5,
            'agenda' => 'A',
            'decisions' => 'B',
        ])->assertForbidden();
    }

    public function test_public_aspirations_submission_and_admin_management_with_rbac(): void
    {
        $this->get('/')->assertOk();
        $this->get('/aspirasi')->assertOk();

        $this->post('/aspirasi', [
            'sender_name' => 'Siswa XI RPL',
            'sender_class' => 'XI RPL 1',
            'category' => 'Kegiatan',
            'subject' => 'Usulan Lomba Desain Poster Digital',
            'message' => 'Mohon ditambahkan cabang lomba desain poster digital pada Class Meeting semester ini.',
        ])->assertRedirect();

        $aspiration = Aspiration::where('subject', 'Usulan Lomba Desain Poster Digital')->firstOrFail();
        $this->assertEquals('new', $aspiration->status);

        $superAdmin = Admin::where('email', 'superadmin@osis.sch.id')->firstOrFail();
        $this->actingAs($superAdmin);
        $this->get('/admin/aspirasi')->assertOk();
        $this->put("/admin/aspirasi/{$aspiration->id}", [
            'status' => 'in_progress',
            'internal_notes' => 'Diteruskan ke Sekbid 6 untuk pembahasan.',
        ])->assertRedirect();

        $this->assertDatabaseHas('aspirations', [
            'id' => $aspiration->id,
            'status' => 'in_progress',
        ]);

        $pembina = Admin::where('email', 'pembina@osis.sch.id')->firstOrFail();
        $this->actingAs($pembina);
        $this->get('/pembina/aspirasi')->assertOk();
        $this->put("/pembina/aspirasi/{$aspiration->id}", [
            'status' => 'resolved',
        ])->assertForbidden();
    }

    public function test_anti_bullying_private_submission_tracking_and_strict_7_portal_isolation(): void
    {
        Storage::fake('local');

        // 1. Public student submits bullying report with private evidence
        $res = $this->post('/pengaduan-bullying', [
            'reporter_role' => 'korban',
            'reporter_name' => 'Siswa Pelapor',
            'reporter_class' => 'X RPL 1',
            'category' => 'Verbal (Mengejek, Menghina, Mengancam)',
            'reported_person' => 'Inisial X',
            'incident_location' => 'Koridor Gedung B',
            'urgency' => 'high',
            'chronology' => 'Terjadi ejekan dan ancaman berulang kali di koridor sekolah saat jam istirahat.',
            'evidence' => UploadedFile::fake()->create('bukti_chat.pdf', 80, 'application/pdf'),
        ]);
        $res->assertRedirect();
        $res->assertSessionHas('bullying_ticket');

        $ticket = session('bullying_ticket');
        $report = BullyingReport::where('ticket_code', $ticket['ticket_code'])->firstOrFail();
        Storage::disk('local')->assertExists($report->evidence_path);

        // 2. Wrong PIN is rejected
        $this->post('/pengaduan-bullying/cek', [
            'ticket_code' => $ticket['ticket_code'],
            'pin' => '000000',
        ])->assertSessionHasErrors('ticket_code');

        // 3. Guru BK logs in -> redirected to /bk/dashboard and handles report
        $guruBk = Admin::where('email', 'bk@osis.sch.id')->firstOrFail();
        $this->post('/login', [
            'email' => 'bk@osis.sch.id',
            'password' => 'bkosis2026',
        ])->assertRedirect('/bk/dashboard');

        $this->get('/bk/dashboard')->assertOk();
        $this->get('/bk/pengaduan-bullying')->assertOk();
        $this->postJson("/bk/pengaduan-bullying/{$report->id}/log-view")->assertOk();
        $this->get("/bk/pengaduan-bullying/{$report->id}/bukti")->assertOk();

        $this->put("/bk/pengaduan-bullying/{$report->id}", [
            'status' => 'counseling',
            'urgency' => 'high',
            'bk_response' => 'Kami sudah menjadwalkan pendampingan tertutup di Ruang BK.',
            'internal_notes' => 'RAHASIA_KONSELING_INTERNAL_ONLY',
        ])->assertRedirect();

        // Guru BK is blocked from OSIS portals
        $this->get('/admin/akun')->assertForbidden();
        $this->get('/sekretaris/surat')->assertForbidden();
        $this->get('/ketua/dashboard')->assertForbidden();

        // 4. Pembina can also access & monitor bullying via /pembina/pengaduan-bullying
        $pembina = Admin::where('email', 'pembina@osis.sch.id')->firstOrFail();
        $this->actingAs($pembina);
        $this->get('/pembina/pengaduan-bullying')->assertOk();

        // 5. ALL student roles (Ketua, Sekretaris, Bendahara, Sekbid) are STRICTLY FORBIDDEN from bullying
        foreach (['ketua', 'sekretaris', 'bendahara', 'ketua_bidang'] as $studentRole) {
            $studentOfficer = Admin::create([
                'name' => 'Student '.$studentRole,
                'email' => "{$studentRole}.iso@osis.sch.id",
                'password' => Hash::make('password123'),
                'role' => $studentRole,
                'is_active' => true,
            ]);
            $studentOfficer->syncRoles([$studentRole]);

            $this->actingAs($studentOfficer);
            $this->get('/bk/pengaduan-bullying')->assertForbidden();
            $this->get('/pembina/pengaduan-bullying')->assertForbidden();
            $this->get('/admin/pengaduan-bullying')->assertForbidden();
        }

        // 6. Public student tracks status with valid Ticket + PIN (sees bk_response, NEVER internal_notes)
        $this->post('/sekbid/logout');
        $trackRes = $this->post('/pengaduan-bullying/cek', [
            'ticket_code' => $ticket['ticket_code'],
            'pin' => $ticket['pin'],
        ]);
        $trackRes->assertRedirect();
        $trackData = session('bullying_track');
        $this->assertEquals('counseling', $trackData['status']);
        $this->assertStringContainsString('pendampingan tertutup', $trackData['bk_response']);
        $this->assertArrayNotHasKey('internal_notes', $trackData);
    }
}
