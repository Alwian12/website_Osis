<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Announcement;
use App\Models\Competition;
use App\Models\Event;
use App\Models\Participant;
use App\Models\RegistrationPeriod;
use App\Models\RegistrationReport;
use App\Models\SchoolClass;
use Carbon\Carbon;
use Database\Seeders\WebUtamaOsisSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OsisCompetitionHubTest extends TestCase
{
    use RefreshDatabase;

    private Admin $ketua;

    private Admin $sekretaris;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(WebUtamaOsisSeeder::class);

        $this->ketua = Admin::create([
            'name' => 'Ketua OSIS',
            'email' => 'ketua@osis.sch.id',
            'password' => Hash::make('password123'),
            'role' => 'ketua',
            'is_active' => true,
        ]);
        $this->ketua->syncRoles(['ketua']);

        $this->sekretaris = Admin::create([
            'name' => 'Sekretaris OSIS',
            'email' => 'sekretaris@osis.sch.id',
            'password' => Hash::make('password123'),
            'role' => 'sekretaris',
            'is_active' => true,
        ]);
        $this->sekretaris->syncRoles(['sekretaris']);
    }

    public function test_public_pages_are_accessible_without_login(): void
    {
        $event = Event::create([
            'name' => 'Class Meeting 2026',
            'slug' => 'class-meeting-2026',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(3)->toDateString(),
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'created_by' => $this->sekretaris->id,
        ]);

        $comp = Competition::create([
            'event_id' => $event->id,
            'name' => 'Futsal',
            'slug' => 'futsal',
            'competition_type' => 'team',
            'quota' => 16,
            'publication_status' => 'published',
        ]);

        Announcement::create([
            'event_id' => $event->id,
            'title' => 'Info TM Futsal',
            'slug' => 'info-tm-futsal',
            'content' => 'Technical meeting besok.',
            'publication_status' => 'published',
            'published_at' => now(),
            'created_by' => $this->sekretaris->id,
        ]);

        $this->get('/')->assertOk();
        $this->get('/kegiatan')->assertOk();
        $this->get('/lomba')->assertOk();
        $this->get("/lomba/{$comp->slug}")->assertOk();
        $this->get('/periode-pendaftaran')->assertOk();
        $this->get('/peserta')->assertOk();
        $this->get('/pengumuman')->assertOk();
        $this->get('/pengumuman/info-tm-futsal')->assertOk();
        $this->get('/lapor-kesalahan')->assertOk();
    }

    public function test_students_cannot_access_admin_dashboard(): void
    {
        $this->get('/admin/dashboard')->assertRedirect('/admin/login');
        $this->get('/admin/peserta')->assertRedirect('/admin/login');
        $this->get('/admin/activity-log')->assertRedirect('/admin/login');
    }

    public function test_ketua_and_sekretaris_can_login_and_access_dashboard(): void
    {
        $this->post('/login', [
            'email' => 'ketua@osis.sch.id',
            'password' => 'password123',
        ])->assertRedirect('/ketua/dashboard');

        $this->get('/ketua/dashboard')->assertOk();
        $this->post('/ketua/logout')->assertRedirect('/admin/login');

        $this->post('/login', [
            'email' => 'sekretaris@osis.sch.id',
            'password' => 'password123',
        ])->assertRedirect('/sekretaris/dashboard');

        $this->get('/sekretaris/dashboard')->assertOk();
    }

    public function test_admin_can_manage_events_competitions_participants_and_activity_logs(): void
    {
        $this->actingAs($this->sekretaris);

        // Create Event
        $this->post('/sekretaris/kegiatan', [
            'name' => 'Festival Seni 2026',
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-05',
            'period_year' => '2026/2027',
            'status' => 'upcoming',
            'is_active' => true,
        ])->assertRedirect();

        $event = Event::where('name', 'Festival Seni 2026')->firstOrFail();

        // Create Competition
        $this->post('/sekretaris/lomba', [
            'event_id' => $event->id,
            'name' => 'Desain Poster',
            'competition_type' => 'individual',
            'quota' => 30,
            'publication_status' => 'published',
        ])->assertRedirect();

        $competition = Competition::where('name', 'Desain Poster')->firstOrFail();

        // Create Registration Period
        $this->post('/sekretaris/periode', [
            'competition_id' => $competition->id,
            'start_at' => Carbon::now()->subDay()->toDateTimeString(),
            'end_at' => Carbon::now()->addDays(3)->toDateTimeString(),
            'status' => 'open',
            'manual_override' => false,
        ])->assertRedirect();

        $this->assertEquals('open', RegistrationPeriod::first()->effective_status);

        // Create Participant
        $this->post('/sekretaris/peserta', [
            'competition_id' => $competition->id,
            'full_name' => 'Citra Amelia',
            'class' => 'XI-1',
            'verification_status' => 'pending_verification',
            'public_visibility' => false,
            'notes' => 'RAHASIA_INTERNAL_NOTE',
        ])->assertRedirect();

        // Duplicate prevention check
        $this->post('/sekretaris/peserta', [
            'competition_id' => $competition->id,
            'full_name' => 'citra amelia',
            'class' => 'xi-1',
            'verification_status' => 'pending_verification',
        ])->assertSessionHasErrors('full_name');

        $participant = Participant::where('full_name', 'Citra Amelia')->firstOrFail();

        // Private / unverified participant MUST NOT appear on public list
        $this->get('/peserta')
            ->assertOk()
            ->assertDontSee('Citra Amelia')
            ->assertDontSee('RAHASIA_INTERNAL_NOTE');

        // Verify and publish participant
        $this->patch("/sekretaris/peserta/{$participant->id}/status", [
            'verification_status' => 'accepted',
            'public_visibility' => true,
            'notes' => 'RAHASIA_INTERNAL_NOTE',
        ])->assertRedirect();

        // Now participant appears publicly, WITHOUT internal notes
        $this->get('/peserta')
            ->assertOk()
            ->assertSee('Citra Amelia')
            ->assertSee('XI-1')
            ->assertDontSee('RAHASIA_INTERNAL_NOTE');

        // Activity logs recorded
        $this->assertGreaterThanOrEqual(4, ActivityLog::count());

        // Export CSV & XLSX work
        $this->get('/sekretaris/statistik/ekspor?format=csv')->assertOk();
        $this->get('/sekretaris/statistik/ekspor?format=xlsx')->assertOk();

        // Archive, restore, and permanently delete event
        $this->patch("/sekretaris/kegiatan/{$event->id}/arsip")->assertRedirect();
        $this->assertEquals('archived', $event->fresh()->status);
        $this->get('/sekretaris/arsip')->assertOk()->assertSee('Festival Seni 2026');
        $this->delete("/sekretaris/arsip/{$event->id}")->assertRedirect();
        $this->assertNull(Event::withTrashed()->find($event->id));
    }

    public function test_public_student_can_submit_error_report_and_admin_can_resolve_it(): void
    {
        $response = $this->post('/lapor-kesalahan', [
            'reporter_name' => 'Andi Saputra',
            'reporter_class' => 'X-1',
            'participant_reference' => 'Andi Saputra',
            'report_type' => 'wrong_class',
            'description' => 'Kelas saya tertulis X-2 padahal seharusnya kelas X-1.',
            'contact_info' => '081234567890',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('report_number');

        $report = RegistrationReport::firstOrFail();
        $this->assertStringStartsWith('RPT-', $report->report_number);
        $this->assertEquals('new', $report->status);

        $this->actingAs($this->sekretaris);
        $this->patch("/sekretaris/laporan-kesalahan/{$report->id}/status", [
            'status' => 'resolved',
            'note' => 'Data kelas telah diperbaiki menjadi X-1.',
        ])->assertRedirect();

        $this->assertEquals('resolved', $report->fresh()->status);
        $this->assertEquals(1, $report->updates()->count());

        // Public student can track their report status without leaking contact_info
        $this->get('/lapor-kesalahan?nomor='.$report->report_number)
            ->assertOk()
            ->assertSee($report->report_number)
            ->assertSee('Data kelas telah diperbaiki menjadi X-1.')
            ->assertDontSee('081234567890');

        // Sekretaris can clean up resolved/rejected reports
        $this->delete('/sekretaris/laporan-kesalahan-bersihkan')->assertRedirect();
        $this->assertEquals(0, RegistrationReport::count());
    }

    public function test_quota_team_duplicate_bulk_publish_scheduled_announcement_and_password_change(): void
    {
        $this->actingAs($this->sekretaris);

        $event = Event::create([
            'name' => 'Turnamen Futsal 2026',
            'slug' => 'turnamen-futsal-2026',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(2)->toDateString(),
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'created_by' => $this->sekretaris->id,
        ]);

        $teamComp = Competition::create([
            'event_id' => $event->id,
            'name' => 'Futsal 5v5',
            'slug' => 'futsal-5v5',
            'competition_type' => 'team',
            'quota' => 2,
            'publication_status' => 'published',
        ]);

        // Add first team
        $this->post('/sekretaris/peserta', [
            'competition_id' => $teamComp->id,
            'full_name' => 'Kapten A',
            'class' => 'X-1',
            'team_name' => 'Garuda',
            'verification_status' => 'pending_verification',
        ])->assertRedirect();

        // Duplicate team_name rejected
        $this->post('/sekretaris/peserta', [
            'competition_id' => $teamComp->id,
            'full_name' => 'Kapten B',
            'class' => 'X-2',
            'team_name' => 'garuda',
            'verification_status' => 'pending_verification',
        ])->assertSessionHasErrors('team_name');

        // Add second team (reaches quota=2)
        $this->post('/sekretaris/peserta', [
            'competition_id' => $teamComp->id,
            'full_name' => 'Kapten B',
            'class' => 'X-2',
            'team_name' => 'Elang',
            'verification_status' => 'pending_verification',
        ])->assertRedirect();

        // Third team blocked by quota
        $this->post('/sekretaris/peserta', [
            'competition_id' => $teamComp->id,
            'full_name' => 'Kapten C',
            'class' => 'X-3',
            'team_name' => 'Rajawali',
            'verification_status' => 'pending_verification',
        ])->assertSessionHasErrors('competition_id');

        // Bulk verify & publish
        $ids = Participant::where('competition_id', $teamComp->id)->pluck('id')->all();
        $this->post('/sekretaris/peserta/bulk-status', [
            'ids' => $ids,
            'verification_status' => 'accepted',
            'public_visibility' => true,
        ])->assertRedirect();

        $this->assertEquals(2, Participant::publiclyVisible()->count());

        // Future scheduled announcement is NOT visible publicly
        Announcement::create([
            'event_id' => $event->id,
            'title' => 'PENGUMUMAN_MASA_DEPAN',
            'slug' => 'pengumuman-masa-depan',
            'content' => 'Belum waktunya tayang.',
            'publication_status' => 'scheduled',
            'published_at' => now()->addDays(2),
            'created_by' => $this->sekretaris->id,
        ]);

        $this->get('/pengumuman')->assertOk()->assertDontSee('PENGUMUMAN_MASA_DEPAN');

        // Custom 404 page renders cleanly
        $this->get('/halaman-tidak-ada-xyz')->assertNotFound();

        // Password update works
        $this->put('/sekretaris/pengaturan/password', [
            'current_password' => 'password123',
            'password' => 'newsecret99',
            'password_confirmation' => 'newsecret99',
        ])->assertRedirect();

        $this->assertTrue(Hash::check('newsecret99', $this->sekretaris->fresh()->password));
    }

    public function test_class_matrix_quick_register_two_teams_and_limit_enforcement(): void
    {
        $this->actingAs($this->sekretaris);

        // Create Master Kelas SMK
        $this->post('/sekretaris/per-kelas/master', [
            'name' => 'X RPL 1',
            'grade' => 'X',
            'major' => 'RPL',
        ])->assertRedirect();

        $schoolClass = SchoolClass::where('name', 'X RPL 1')->firstOrFail();

        $event = Event::create([
            'name' => 'Class Meeting SMK 2026',
            'slug' => 'class-meeting-smk-2026',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(3)->toDateString(),
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'created_by' => $this->sekretaris->id,
        ]);

        $comp = Competition::create([
            'event_id' => $event->id,
            'name' => 'Futsal SMK',
            'slug' => 'futsal-smk',
            'competition_type' => 'team',
            'quota' => 20,
            'max_entries_per_class' => 2,
            'publication_status' => 'published',
        ]);

        // Quick register 2 teams at once for X RPL 1
        $this->post('/sekretaris/per-kelas/daftar', [
            'competition_id' => $comp->id,
            'school_class_id' => $schoolClass->id,
            'auto_publish' => true,
            'entries' => [
                ['full_name' => 'Andi', 'team_name' => 'RPL Tim A', 'members' => 'Andi, Bima, Candra'],
                ['full_name' => 'Daffa', 'team_name' => 'RPL Tim B', 'members' => 'Daffa, Eka, Fikri'],
            ],
        ])->assertRedirect();

        $this->assertEquals(2, Participant::where('school_class_id', $schoolClass->id)->count());

        // Attempting to add a 3rd team for X RPL 1 is blocked by max_entries_per_class=2
        $this->post('/sekretaris/per-kelas/daftar', [
            'competition_id' => $comp->id,
            'school_class_id' => $schoolClass->id,
            'auto_publish' => true,
            'entries' => [
                ['full_name' => 'Galih', 'team_name' => 'RPL Tim C'],
            ],
        ])->assertSessionHasErrors('entries');

        // Matrix admin & public recap both render cleanly
        $this->get('/sekretaris/per-kelas')->assertOk()->assertSee('X RPL 1');
        $this->get('/peserta')->assertOk()->assertSee('X RPL 1')->assertSee('RPL Tim A');

        // Edit Master Kelas syncs grade, major, name, and linked participants
        $this->put("/sekretaris/per-kelas/master/{$schoolClass->id}", [
            'name' => 'XI DKV 1',
            'grade' => 'XI',
            'major' => 'DKV',
        ])->assertRedirect();

        $this->assertEquals('XI DKV 1', $schoolClass->fresh()->name);
        $this->assertEquals('XI', $schoolClass->fresh()->grade);
        $this->assertEquals(2, Participant::where('class', 'XI DKV 1')->count());

        // Export matrix Excel endpoint works
        $this->get('/sekretaris/per-kelas/ekspor')->assertOk();
    }

    public function test_ketua_osis_is_strictly_monitoring_read_only(): void
    {
        $this->actingAs($this->ketua);

        // Ketua OSIS can view all monitoring & export pages under /ketua
        $this->get('/ketua/dashboard')->assertOk();
        $this->get('/ketua/per-kelas')->assertOk();
        $this->get('/ketua/kegiatan')->assertOk();
        $this->get('/ketua/peserta')->assertOk();
        $this->get('/ketua/statistik')->assertOk();
        $this->get('/ketua/activity-log')->assertOk();
        $this->get('/ketua/per-kelas/ekspor')->assertOk();

        // Ketua OSIS is forbidden from creating/modifying operational data
        $this->post('/ketua/kegiatan', [
            'name' => 'Test Illegal',
            'start_date' => '2026-12-01',
            'end_date' => '2026-12-02',
            'period_year' => '2026/2027',
            'status' => 'draft',
        ])->assertForbidden();

        $this->post('/ketua/per-kelas/master', [
            'name' => 'X TEST 1',
            'grade' => 'X',
        ])->assertForbidden();
    }
}

