<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Competition;
use App\Models\Division;
use App\Models\Event;
use App\Models\FinanceDue;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Models\Participant;
use App\Models\SchoolLeader;
use App\Models\WorkProgram;
use App\Support\CsvSanitizer;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\SchoolLeaderSeeder;
use Database\Seeders\WebUtamaOsisSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditSecurityFixesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        $this->seed(WebUtamaOsisSeeder::class);
        $this->seed(SchoolLeaderSeeder::class);
    }

    public function test_bullying_audit_logs_are_hidden_from_non_bk_student_roles(): void
    {
        $bk = Admin::where('role', 'guru_bk')->firstOrFail();
        $ketua = Admin::where('role', 'ketua')->firstOrFail();
        $pembina = Admin::where('role', 'pembina')->firstOrFail();

        ActivityLog::create([
            'admin_id' => $bk->id,
            'activity_type' => 'bullying.updated',
            'description' => 'RAHASIA-TIKET-BLY-99999 sedang konseling',
        ]);

        // Ketua OSIS MUST NOT see bullying.* logs in activity-log or dashboard
        $ketuaLogs = $this->actingAs($ketua)->get('/ketua/activity-log');
        $ketuaLogs->assertOk();
        $this->assertStringNotContainsString('RAHASIA-TIKET-BLY-99999', $ketuaLogs->getContent());

        $ketuaDash = $this->actingAs($ketua)->get('/ketua/dashboard');
        $ketuaDash->assertOk();
        $this->assertStringNotContainsString('RAHASIA-TIKET-BLY-99999', $ketuaDash->getContent());

        // Pembina CAN see bullying.* logs
        $pembinaLogs = $this->actingAs($pembina)->get('/pembina/activity-log');
        $pembinaLogs->assertOk();
        $this->assertStringContainsString('RAHASIA-TIKET-BLY-99999', $pembinaLogs->getContent());
    }

    public function test_security_headers_and_root_portal_redirects_work(): void
    {
        $resp = $this->get('/');
        $resp->assertOk();
        $resp->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $resp->assertHeader('X-Content-Type-Options', 'nosniff');
        $resp->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        foreach (['admin', 'ketua', 'sekretaris', 'bendahara', 'sekbid', 'bk', 'pembina'] as $portal) {
            $this->get("/{$portal}")->assertRedirect("/{$portal}/dashboard");
        }
    }

    public function test_csv_sanitizer_neutralizes_formula_injection(): void
    {
        $this->assertSame("'=CMD|' /C calc'!A0", CsvSanitizer::cell("=CMD|' /C calc'!A0"));
        $this->assertSame("'+SUM(A1:A2)", CsvSanitizer::cell('+SUM(A1:A2)'));
        $this->assertSame("'@SUM(1+1)", CsvSanitizer::cell('@SUM(1+1)'));
        $this->assertSame("'-1+1", CsvSanitizer::cell('-1+1'));
        $this->assertSame('-50000', CsvSanitizer::cell('-50000'));
        $this->assertSame('OSIS SMKN 1 Air Putih', CsvSanitizer::cell('OSIS SMKN 1 Air Putih'));
    }

    public function test_sekbid_cannot_delete_approved_program_and_public_edits_reset_acc(): void
    {
        $division = Division::where('slug', '!=', 'pengurus-inti')->firstOrFail();
        $period = OrganizationPeriod::firstOrFail();

        $ketuaSekbid = Admin::create([
            'name' => 'Ketua Sekbid Audit Test',
            'email' => 'sekbid.audit@osis.sch.id',
            'password' => 'password123',
            'role' => 'ketua_bidang',
            'division_id' => $division->id,
            'is_active' => true,
        ]);
        $ketuaSekbid->syncRoles(['ketua_bidang']);

        $program = WorkProgram::create([
            'period_id' => $period->id,
            'division_id' => $division->id,
            'name' => 'Proker Sudah ACC',
            'slug' => 'proker-sudah-acc',
            'description' => 'Deskripsi awal resmi',
            'progress_percent' => 30,
            'status' => 'in_progress',
            'is_public' => true,
            'created_by' => $ketuaSekbid->id,
        ]);

        // Sekbid cannot delete approved program
        $this->actingAs($ketuaSekbid)
            ->delete("/sekbid/program-kerja/{$program->id}")
            ->assertForbidden();

        // Updating only progress_percent keeps is_public = true
        $this->actingAs($ketuaSekbid)
            ->put("/sekbid/program-kerja/{$program->id}", [
                'period_id' => $period->id,
                'division_id' => $division->id,
                'name' => 'Proker Sudah ACC',
                'description' => 'Deskripsi awal resmi',
                'progress_percent' => 75,
                'status' => 'in_progress',
            ])
            ->assertRedirect();
        $this->assertTrue($program->fresh()->is_public);
        $this->assertSame(75, $program->fresh()->progress_percent);

        // Changing public title resets is_public = false (requires re-ACC)
        $this->actingAs($ketuaSekbid)
            ->put("/sekbid/program-kerja/{$program->id}", [
                'period_id' => $period->id,
                'division_id' => $division->id,
                'name' => 'Proker Diubah Tanpa ACC',
                'description' => 'Deskripsi awal resmi',
                'progress_percent' => 80,
                'status' => 'in_progress',
            ])
            ->assertRedirect();
        $this->assertFalse($program->fresh()->is_public);
    }

    public function test_public_reg_tracking_hides_internal_notes_and_finance_dues_preserves_paid_at(): void
    {
        $event = Event::create([
            'name' => 'Event Audit',
            'slug' => 'event-audit',
            'period_year' => '2026',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays(5)->toDateString(),
            'status' => 'ongoing',
            'is_active' => true,
        ]);

        $comp = Competition::create([
            'event_id' => $event->id,
            'name' => 'Lomba Audit',
            'slug' => 'lomba-audit',
            'competition_type' => 'individual',
            'quota' => 20,
            'publication_status' => 'published',
        ]);

        Participant::create([
            'competition_id' => $comp->id,
            'registration_number' => 'REG-2026-8888',
            'full_name' => 'Budi Audit',
            'class' => 'XI RPL 1',
            'verification_status' => 'pending_verification',
            'public_visibility' => false,
            'notes' => 'CATATAN-RAHASIA-INTERNAL-08123456789',
            'registered_at' => now(),
        ]);

        $track = $this->get('/peserta?reg=REG-2026-8888');
        $track->assertOk();
        $this->assertStringNotContainsString('CATATAN-RAHASIA-INTERNAL', $track->getContent());

        // FinanceDue preserves historical paid_at
        $bendahara = Admin::where('role', 'bendahara')->first() ?? Admin::create([
            'name' => 'Bendahara Audit Test',
            'email' => 'bendahara.audit@osis.sch.id',
            'password' => 'password123',
            'role' => 'bendahara',
            'is_active' => true,
        ]);
        $bendahara->syncRoles(['bendahara']);
        $officer = OfficerProfile::firstOrFail();
        FinanceDue::create([
            'officer_profile_id' => $officer->id,
            'year' => 2026,
            'month' => 11,
            'amount' => 10000,
            'status' => 'paid',
            'paid_at' => '2026-11-05',
            'recorded_by' => $bendahara->id,
        ]);

        $this->actingAs($bendahara)
            ->post('/bendahara/keuangan/iuran', [
                'year' => 2026,
                'month' => 11,
                'default_amount' => 10000,
                'items' => [
                    [
                        'officer_profile_id' => $officer->id,
                        'status' => 'paid',
                        'amount' => 10000,
                    ],
                ],
            ])
            ->assertRedirect();

        $due = FinanceDue::where('officer_profile_id', $officer->id)->where('year', 2026)->where('month', 11)->firstOrFail();
        $this->assertSame('2026-11-05', $due->paid_at?->toDateString());
    }

    public function test_sekretaris_can_update_school_leaders(): void
    {
        $sekretaris = Admin::where('role', 'sekretaris')->firstOrFail();
        $leader = SchoolLeader::where('role_key', 'kepsek')->firstOrFail();

        $this->actingAs($sekretaris)
            ->post("/sekretaris/struktur-pengurus/pimpinan/{$leader->id}", [
                'tier_label' => 'Pelindung & Penanggung Jawab',
                'role_title' => 'Kepala Sekolah',
                'full_name' => 'Hendra Robertho Siregar, S.Kom, M.Pd',
                'unit' => 'Kepala SMK Negeri 1 Air Putih',
                'quote' => 'Sambutan terbaru dari Sekretaris.',
                'sort_order' => 1,
                'is_active' => 1,
            ])
            ->assertRedirect();

        $this->assertSame('Sambutan terbaru dari Sekretaris.', $leader->fresh()->quote);
    }
}

