<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Article;
use App\Models\BullyingReport;
use App\Models\Competition;
use App\Models\Correspondence;
use App\Models\Division;
use App\Models\Event;
use App\Models\FinanceTransaction;
use App\Models\MeetingMinute;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Models\Participant;
use App\Models\RegistrationPeriod;
use App\Models\SchoolClass;
use App\Models\WorkProgram;
use Database\Seeders\WebUtamaOsisSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ExtendedFeaturesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(WebUtamaOsisSeeder::class);
    }

    private function makeAccount(string $role, string $email, string $name = 'Test User'): Admin
    {
        $admin = Admin::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => $role,
            'is_active' => true,
        ]);
        $admin->syncRoles([$role]);

        return $admin;
    }

    public function test_bendahara_can_manage_finance_and_pembina_is_read_only(): void
    {
        $bendahara = $this->makeAccount('bendahara', 'bendahara.test@osis.sch.id', 'Bendahara Test');
        $pembina = $this->makeAccount('pembina', 'pembina.test@osis.sch.id', 'Pembina Test');

        $this->actingAs($bendahara)
            ->get('/bendahara/keuangan')
            ->assertOk();

        $this->actingAs($bendahara)
            ->post('/bendahara/keuangan', [
                'type' => 'income',
                'category' => 'iuran_kas',
                'title' => 'Iuran Kas November 2026',
                'amount' => 250000,
                'transaction_date' => '2026-11-30',
                'payment_method' => 'cash',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('finance_transactions', [
            'title' => 'Iuran Kas November 2026',
            'amount' => 250000,
        ]);

        // Pembina can view transparently & export, but cannot mutate
        $this->actingAs($pembina)
            ->get('/pembina/keuangan')
            ->assertOk();

        $this->actingAs($pembina)
            ->post('/pembina/keuangan', [
                'type' => 'expense',
                'category' => 'atk',
                'title' => 'Unauthorized',
                'amount' => 10000,
                'transaction_date' => '2026-11-30',
                'payment_method' => 'cash',
            ])
            ->assertForbidden();
    }

    public function test_sekbid_can_submit_draft_article_and_ketua_can_publish_it(): void
    {
        $sekbid = $this->makeAccount('anggota_bidang', 'anggota.test@osis.sch.id', 'Anggota Sekbid');
        $ketua = $this->makeAccount('ketua', 'ketua.test@osis.sch.id', 'Ketua Test');

        $this->actingAs($sekbid)
            ->get('/sekbid/berita')
            ->assertOk();

        $this->actingAs($sekbid)
            ->post('/sekbid/berita', [
                'title' => 'Liputan Class Meeting Sekbid 6',
                'category' => 'liputan',
                'content' => 'Kegiatan berjalan lancar dan diikuti seluruh kelas.',
                'status' => 'published', // Should be forced to pending_review
            ])
            ->assertRedirect();

        $article = Article::where('title', 'Liputan Class Meeting Sekbid 6')->firstOrFail();
        $this->assertEquals('pending_review', $article->status);

        $this->actingAs($ketua)
            ->patch("/ketua/berita/{$article->id}/terbitkan")
            ->assertRedirect();

        $this->assertEquals('published', $article->fresh()->status);
    }

    public function test_sekretaris_can_edit_correspondence_and_save_meeting_attendance_and_pembina_can_review(): void
    {
        $sekretaris = $this->makeAccount('sekretaris', 'sekre.test@osis.sch.id', 'Sekretaris Test');
        $pembina = $this->makeAccount('pembina', 'pembina2.test@osis.sch.id', 'Pembina Test 2');

        $letter = Correspondence::create([
            'type' => 'outgoing',
            'letter_number' => '001/OSIS/2026',
            'letter_date' => '2026-11-29',
            'subject' => 'Undangan Awal',
            'sender_or_recipient' => 'Kepala Sekolah',
            'category' => 'undangan',
            'status' => 'draft',
            'created_by' => $sekretaris->id,
        ]);

        $this->actingAs($sekretaris)
            ->post("/sekretaris/surat/{$letter->id}", [
                'type' => 'outgoing',
                'letter_number' => '001/OSIS-REV/2026',
                'letter_date' => '2026-11-30',
                'subject' => 'Undangan Revisi',
                'sender_or_recipient' => 'Kepala Sekolah',
                'category' => 'undangan',
                'status' => 'sent',
            ])
            ->assertRedirect();

        $this->assertEquals('001/OSIS-REV/2026', $letter->fresh()->letter_number);

        $period = OrganizationPeriod::firstOrFail();
        $division = Division::firstOrFail();
        $officer = OfficerProfile::create([
            'period_id' => $period->id,
            'division_id' => $division->id,
            'full_name' => 'Pengurus Hadir Test',
            'position_title' => 'Anggota',
            'is_public' => true,
        ]);

        $this->actingAs($sekretaris)->get('/sekretaris/notulen')->assertOk();

        $minute = MeetingMinute::create([
            'title' => 'Rapat Evaluasi',
            'meeting_date' => '2026-11-30',
            'attendees_count' => 0,
            'agenda' => 'Evaluasi proker',
            'decisions' => 'Lanjutkan proker',
            'created_by' => $sekretaris->id,
        ]);

        $this->actingAs($sekretaris)
            ->post("/sekretaris/notulen/{$minute->id}/absensi", [
                'items' => [
                    ['officer_profile_id' => $officer->id, 'status' => 'hadir', 'note' => 'Tepat waktu'],
                ],
            ])
            ->assertRedirect();

        $this->assertEquals(1, $minute->fresh()->attendees_count);

        $program = WorkProgram::firstOrFail();
        $this->actingAs($pembina)
            ->patch("/pembina/program-kerja/{$program->id}/disposisi", [
                'pembina_status' => 'approved',
                'pembina_note' => 'Silakan dilaksanakan sesuai jadwal.',
            ])
            ->assertRedirect();

        $this->assertEquals('approved', $program->fresh()->pembina_status);
    }

    public function test_bk_can_assign_handler_and_export_anonymized_bullying_csv(): void
    {
        $bk1 = $this->makeAccount('guru_bk', 'bk1.test@bk.osis.sch.id', 'Syarifah Mahani, S.Psi');
        $bk2 = $this->makeAccount('guru_bk', 'bk2.test@bk.osis.sch.id', 'Tri Wahyuni, S.Pd');

        $report = BullyingReport::create([
            'ticket_code' => 'BLY-2026-99999',
            'tracking_pin_hash' => Hash::make('123456'),
            'reporter_role' => 'korban',
            'reporter_name' => 'Siswa Rahasia',
            'category' => 'Perundungan Verbal',
            'chronology' => 'Kronologi test yang cukup panjang untuk validasi.',
            'urgency' => 'high',
            'status' => 'new',
        ]);

        $this->actingAs($bk1)
            ->put("/bk/pengaduan-bullying/{$report->id}", [
                'status' => 'counseling',
                'urgency' => 'high',
                'handled_by' => $bk2->id,
                'bk_response' => 'Sudah dijadwalkan konseling.',
                'internal_notes' => 'Ditangani Bu Tri.',
            ])
            ->assertRedirect();

        $this->assertEquals($bk2->id, $report->fresh()->handled_by);

        $csv = $this->actingAs($bk1)
            ->get('/bk/pengaduan-bullying/ekspor')
            ->assertOk()
            ->streamedContent();

        $this->assertStringContainsString('BLY-2026-99999', $csv);
        $this->assertStringNotContainsString('Siswa Rahasia', $csv);
    }

    public function test_public_calendar_and_online_competition_registration_work(): void
    {
        $this->get('/kalender')->assertOk();

        $event = Event::create([
            'name' => 'Class Meeting 2026',
            'slug' => 'class-meeting-2026-test',
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(5)->toDateString(),
        ]);

        $competition = Competition::create([
            'event_id' => $event->id,
            'name' => 'Desain Poster Test',
            'slug' => 'desain-poster-test',
            'competition_type' => 'individual',
            'quota' => 20,
            'max_entries_per_class' => 2,
            'publication_status' => 'published',
        ]);

        RegistrationPeriod::create([
            'competition_id' => $competition->id,
            'start_at' => now()->subDay(),
            'end_at' => now()->addDays(3),
            'quota' => 20,
            'status' => 'open',
            'manual_override' => false,
        ]);

        $schoolClass = SchoolClass::create([
            'name' => 'XI RPL 1',
            'grade' => 'XI',
            'major' => 'RPL',
            'is_active' => true,
        ]);

        $this->post("/lomba/{$competition->slug}/daftar", [
            'full_name' => 'Siswa Pendaftar Online',
            'school_class_id' => $schoolClass->id,
            'contact_phone' => '081234567890',
        ])->assertRedirect();

        $participant = Participant::where('full_name', 'Siswa Pendaftar Online')->firstOrFail();
        $this->assertEquals('pending_verification', $participant->verification_status);
        $this->assertFalse((bool) $participant->public_visibility);
    }

    public function test_ketua_sekbid_and_anggota_sekbid_have_distinct_dashboards_and_gallery_boundaries(): void
    {
        $division = Division::firstOrFail();
        $period = OrganizationPeriod::firstOrFail();

        $ketua = Admin::create([
            'name' => 'Ketua Sekbid Test',
            'email' => 'ketuasekb.test@osis.sch.id',
            'password' => Hash::make('password123'),
            'role' => 'ketua_bidang',
            'division_id' => $division->id,
            'is_active' => true,
        ]);
        $ketua->syncRoles(['ketua_bidang']);

        $anggota = Admin::create([
            'name' => 'Anggota Sekbid Test',
            'email' => 'anggotasekb.test@osis.sch.id',
            'password' => Hash::make('password123'),
            'role' => 'anggota_bidang',
            'division_id' => $division->id,
            'is_active' => true,
        ]);
        $anggota->syncRoles(['anggota_bidang']);

        $existingInDivision = OfficerProfile::where('division_id', $division->id)
            ->where('period_id', $period->id)
            ->count();

        OfficerProfile::create([
            'period_id' => $period->id,
            'division_id' => $division->id,
            'admin_id' => $ketua->id,
            'full_name' => 'Ketua Sekbid Test',
            'position_title' => 'Ketua Sekbid 1',
            'is_public' => true,
        ]);
        OfficerProfile::create([
            'period_id' => $period->id,
            'division_id' => $division->id,
            'admin_id' => $anggota->id,
            'full_name' => 'Anggota Sekbid Test',
            'position_title' => 'Anggota Sekbid 1',
            'is_public' => true,
        ]);

        // Ketua dashboard receives teamMembers; Anggota receives coordinator + empty teamMembers
        $this->actingAs($ketua)
            ->get('/sekbid/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/SekbidDashboard')
                ->where('isKetuaBidang', true)
                ->has('teamMembers', $existingInDivision + 2)
            );

        $this->actingAs($anggota)
            ->get('/sekbid/dashboard')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('admin/SekbidDashboard')
                ->where('isKetuaBidang', false)
                ->has('teamMembers', 0)
                ->where('coordinator.full_name', 'Ketua Sekbid Test')
                ->where('kasNotice.status', 'unpaid')
            );

        // Anggota can view OSIS Finance transparently (read-only)
        $this->actingAs($anggota)
            ->get('/sekbid/keuangan')
            ->assertOk();

        // Anggota cannot delete Ketua's pending gallery, while Ketua CAN delete Anggota's pending gallery
        $ketuaGallery = \App\Models\MediaGallery::create([
            'title' => 'Foto Ketua',
            'category' => 'Kegiatan',
            'image_path' => 'galleries/dummy1.jpg',
            'is_public' => false,
            'uploaded_by' => $ketua->id,
        ]);
        $anggotaGallery = \App\Models\MediaGallery::create([
            'title' => 'Foto Anggota',
            'category' => 'Kegiatan',
            'image_path' => 'galleries/dummy2.jpg',
            'is_public' => false,
            'uploaded_by' => $anggota->id,
        ]);

        $this->actingAs($anggota)
            ->delete("/sekbid/dokumentasi/{$ketuaGallery->id}")
            ->assertForbidden();

        $this->actingAs($ketua)
            ->delete("/sekbid/dokumentasi/{$anggotaGallery->id}")
            ->assertRedirect();
    }

    public function test_public_search_reg_tracking_polls_and_extracurriculars_work(): void
    {
        $this->seed(\Database\Seeders\PublicExtrasSeeder::class);

        // 1. Public Extracurriculars & Global Search
        $this->get('/ekstrakurikuler')->assertOk();
        $this->getJson('/cari?q=Pramuka')
            ->assertOk()
            ->assertJsonFragment(['type' => 'Ekstrakurikuler']);

        // 2. Public Poll voting + duplicate vote prevention
        $poll = \App\Models\Poll::with('options')->firstOrFail();
        $optionId = $poll->options->first()->id;

        $this->get('/polling')->assertOk();
        $this->post("/polling/{$poll->id}/vote", ['poll_option_id' => $optionId])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertEquals(1, $poll->votes()->count());

        // Second vote from same session is rejected
        $this->post("/polling/{$poll->id}/vote", ['poll_option_id' => $optionId])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertEquals(1, $poll->votes()->count());

        // 3. Public REG status tracking strips private phone contact
        $event = Event::create([
            'name' => 'Track Event',
            'slug' => 'track-event',
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(2)->toDateString(),
        ]);
        $comp = Competition::create([
            'event_id' => $event->id,
            'name' => 'Lomba Track',
            'slug' => 'lomba-track',
            'competition_type' => 'individual',
            'quota' => 20,
            'publication_status' => 'published',
        ]);
        Participant::create([
            'competition_id' => $comp->id,
            'registration_number' => 'REG-2026-7777',
            'full_name' => 'Siswa Cek Tiket',
            'class' => 'XI RPL 1',
            'verification_status' => 'pending_verification',
            'public_visibility' => false,
            'notes' => 'Daftar mandiri online • Kontak: 08999999999',
            'registered_at' => now(),
        ]);

        $this->get('/peserta?reg=REG-2026-7777')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('trackedRegistration.registration_number', 'REG-2026-7777')
                ->where('trackedRegistration.verification_status', 'pending_verification')
                ->where('trackedRegistration.notes', null)
            );

        // 4. Sekretaris can manage Polls & Extracurriculars
        $sekre = $this->makeAccount('sekretaris', 'sekre.extras@osis.sch.id', 'Sekre Extras');
        $this->actingAs($sekre)->get('/sekretaris/polling')->assertOk();
        $this->actingAs($sekre)->get('/sekretaris/ekstrakurikuler')->assertOk();
    }
}
