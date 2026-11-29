<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Admin;
use App\Models\Announcement;
use App\Models\Competition;
use App\Models\Event;
use App\Models\Participant;
use App\Models\RegistrationPeriod;
use App\Models\RegistrationReport;
use App\Models\ReportUpdate;
use App\Models\SchoolClass;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\PermissionRegistrar;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Seed unified 10-role RBAC & Web Utama OSIS baseline first
        $this->call(WebUtamaOsisSeeder::class);

        $ketua = Admin::firstOrCreate(
            ['email' => 'ketua@osis.sch.id'],
            [
                'name' => 'Raka Pratama (Ketua OSIS)',
                'password' => Hash::make('password123'),
                'role' => 'ketua',
                'is_active' => true,
            ]
        );
        $ketua->syncRoles(['ketua']);

        $sekretaris = Admin::firstOrCreate(
            ['email' => 'sekretaris@osis.sch.id'],
            [
                'name' => 'Nadia Kusuma (Sekretaris OSIS)',
                'password' => Hash::make('password123'),
                'role' => 'sekretaris',
                'is_active' => true,
            ]
        );
        $sekretaris->syncRoles(['sekretaris']);

        // Seed Master Kelas SMK (X, XI, XII — RPL, TKJ, AKL)
        $grades = ['X', 'XI', 'XII'];
        $majors = ['RPL', 'TKJ', 'AKL'];
        $classesByName = [];

        foreach ($grades as $grade) {
            foreach ($majors as $major) {
                foreach ([1, 2] as $num) {
                    $name = "{$grade} {$major} {$num}";
                    $classesByName[$name] = SchoolClass::firstOrCreate(
                        ['name' => $name],
                        ['grade' => $grade, 'major' => $major, 'is_active' => true]
                    );
                }
            }
        }

        if (Event::count() > 0) {
            return;
        }

        $activeEvent = Event::create([
            'name' => 'Class Meeting Semester Ganjil 2026',
            'slug' => 'class-meeting-semester-ganjil-2026',
            'description' => 'Rangkaian perlombaan olahraga, seni, dan e-sports antar kelas SMK untuk mempererat solidaritas siswa setelah Penilaian Akhir Semester.',
            'location' => 'Lapangan Utama & Aula SMK',
            'start_date' => Carbon::now()->addDays(5)->toDateString(),
            'end_date' => Carbon::now()->addDays(10)->toDateString(),
            'period_year' => '2026/2027',
            'status' => 'ongoing',
            'is_active' => true,
            'created_by' => $sekretaris->id,
        ]);

        $archivedEvent = Event::create([
            'name' => 'Pekan Olahraga & Seni (PORSENI) 2025',
            'slug' => 'porseni-2025',
            'description' => 'Kegiatan tahunan OSIS periode 2025/2026 yang mempertandingkan cabang olahraga dan kreativitas seni siswa.',
            'location' => 'GOR & Lingkungan Sekolah',
            'start_date' => '2025-12-10',
            'end_date' => '2025-12-15',
            'period_year' => '2025/2026',
            'status' => 'archived',
            'is_active' => false,
            'created_by' => $sekretaris->id,
        ]);

        $competitionsData = [
            [
                'name' => 'Futsal Antar Kelas',
                'slug' => 'futsal-antar-kelas',
                'description' => 'Turnamen futsal 5v5 sistem gugur antar kelas. Setiap kelas dapat mengirim maksimal 2 tim.',
                'rules' => "1. Durasi pertandingan 2 x 10 menit.\n2. Setiap kelas mengirim maksimal 2 tim (5 inti + 3 cadangan per tim).\n3. Wajib mengenakan seragam olahraga kelas dan sepatu futsal.",
                'requirements' => "1. Siswa aktif tahun ajaran 2026/2027.\n2. Mendaftar melalui koordinator kelas ke Sekretaris OSIS.",
                'competition_type' => 'team',
                'quota' => 36,
                'max_entries_per_class' => 2,
                'schedule' => '14–16 Desember 2026, 08:00 WIB',
                'location' => 'Lapangan Futsal Sekolah',
                'publication_status' => 'published',
                'period' => ['start' => -3, 'end' => 4, 'status' => 'open'],
            ],
            [
                'name' => 'Desain Poster Digital',
                'slug' => 'desain-poster-digital',
                'description' => 'Lomba desain poster digital bertema "Generasi Vokasi Inovatif". Maksimal 2 perwakilan per kelas.',
                'rules' => "1. Karya orisinal ukuran A3 (300 DPI).\n2. Dikumpulkan dalam format PNG & PDF.",
                'requirements' => "1. Perwakilan kelas (maksimal 2 siswa per kelas).\n2. Membawa perangkat masing-masing saat sesi final.",
                'competition_type' => 'individual',
                'quota' => 36,
                'max_entries_per_class' => 2,
                'schedule' => '15 Desember 2026, 09:00 WIB',
                'location' => 'Lab RPL 1',
                'publication_status' => 'published',
                'period' => ['start' => -4, 'end' => 3, 'status' => 'open'],
            ],
            [
                'name' => 'Cerdas Cermat Umum',
                'slug' => 'cerdas-cermat-umum',
                'description' => 'Kompetisi adu cepat dan tepat pengetahuan umum & teknologi. 1 tim per kelas.',
                'rules' => "1. Satu tim terdiri dari 3 siswa.\n2. Setiap kelas mengirim 1 tim terbaik.",
                'requirements' => "1. Perwakilan resmi dari masing-masing kelas.",
                'competition_type' => 'team',
                'quota' => 18,
                'max_entries_per_class' => 1,
                'schedule' => '16 Desember 2026, 10:00 WIB',
                'location' => 'Aula Utama Lantai 2',
                'publication_status' => 'published',
                'period' => ['start' => 1, 'end' => 6, 'status' => 'upcoming'],
            ],
            [
                'name' => 'Mobile Legends Championship',
                'slug' => 'mobile-legends-championship',
                'description' => 'Turnamen e-sports Mobile Legends 5v5 antar kelas. Setiap kelas boleh mendaftarkan hingga 2 tim.',
                'rules' => "1. Custom Draft Pick 5v5.\n2. Seluruh anggota berasal dari kelas yang sama.",
                'requirements' => "1. Tim terdiri dari 5 pemain inti + 1 cadangan.\n2. Maksimal 2 tim per kelas.",
                'competition_type' => 'team',
                'quota' => 36,
                'max_entries_per_class' => 2,
                'schedule' => '17–18 Desember 2026, 13:00 WIB',
                'location' => 'Aula Utama Sekolah',
                'publication_status' => 'published',
                'period' => ['start' => -2, 'end' => 5, 'status' => 'open'],
            ],
        ];

        $createdCompetitions = [];
        foreach ($competitionsData as $item) {
            $period = $item['period'];
            unset($item['period']);

            $comp = Competition::create([
                ...$item,
                'event_id' => $activeEvent->id,
            ]);

            RegistrationPeriod::create([
                'competition_id' => $comp->id,
                'start_at' => Carbon::now()->addDays($period['start']),
                'end_at' => Carbon::now()->addDays($period['end']),
                'quota' => $comp->quota,
                'status' => $period['status'],
                'manual_override' => false,
            ]);

            $createdCompetitions[] = $comp;
        }

        $archivedComp = Competition::create([
            'event_id' => $archivedEvent->id,
            'name' => 'Bola Voli Putra/Putri',
            'slug' => 'bola-voli-2025',
            'description' => 'Turnamen bola voli PORSENI 2025.',
            'competition_type' => 'team',
            'quota' => 18,
            'max_entries_per_class' => 1,
            'schedule' => '12 Desember 2025',
            'location' => 'Lapangan Voli',
            'publication_status' => 'archived',
        ]);

        // Sample Class-based Participants
        $participantsSeed = [
            [$createdCompetitions[0], 'Andi Saputra', 'X RPL 1', 'Garuda RPL A', 'Andi, Bima, Candra, Daffa, Eka', 'accepted', true, -4],
            [$createdCompetitions[0], 'Fikri Ramadhan', 'X RPL 1', 'Garuda RPL B', 'Fikri, Galih, Hendra, Ilham, Jaya', 'accepted', true, -3],
            [$createdCompetitions[0], 'Budi Pratama', 'X TKJ 1', 'NetRunner TKJ', 'Budi, Kevin, Lutfi, Mario, Naufal', 'accepted', true, -3],
            [$createdCompetitions[0], 'Dimas Anggara', 'XI RPL 1', 'Phoenix XI RPL', 'Dimas, Oki, Panji, Qori, Rafi', 'accepted', true, -2],
            [$createdCompetitions[0], 'Rizky Hidayat', 'XII TKJ 1', 'Titans TKJ', 'Rizky, Surya, Tegar, Umar, Vino', 'pending_verification', false, -1],
            [$createdCompetitions[1], 'Citra Amelia', 'XI RPL 1', null, null, 'accepted', true, -4],
            [$createdCompetitions[1], 'Dina Maharani', 'X AKL 1', null, null, 'accepted', true, -3],
            [$createdCompetitions[1], 'Hana Lestari', 'XII AKL 1', null, null, 'accepted', true, -2],
            [$createdCompetitions[1], 'Bagas Mahendra', 'X TKJ 2', null, null, 'needs_revision', false, -1],
            [$createdCompetitions[2], 'Farhan Hakim', 'XI TKJ 1', 'Cendekia TKJ', 'Farhan, Gita, Hana', 'accepted', true, -2],
            [$createdCompetitions[3], 'Reza Aditya', 'XI RPL 1', 'Shadow RPL A', 'Reza, Aldo, Bayu, Ciko, Dani', 'accepted', true, -2],
            [$createdCompetitions[3], 'Kevin Wijaya', 'XII RPL 1', 'Nova RPL', 'Kevin, Erwin, Fajar, Gilang, Hadi', 'accepted', true, -1],
            [$createdCompetitions[3], 'Alif Pratama', 'X RPL 2', 'Blitz RPL', 'Alif, Indra, Jodi, Krisna, Leo', 'under_review', false, 0],
            [$archivedComp, 'Satria Wibowo', 'XII RPL 1', 'Rajawali RPL', 'Satria, Yoga, Zaki', 'accepted', true, -350],
        ];

        $counter = 1;
        foreach ($participantsSeed as [$comp, $name, $className, $team, $members, $status, $visible, $daysAgo]) {
            Participant::create([
                'competition_id' => $comp->id,
                'school_class_id' => $classesByName[$className]->id ?? null,
                'registration_number' => sprintf('REG-2026-%04d', $counter++),
                'full_name' => $name,
                'class' => $className,
                'team_name' => $team,
                'members' => $members,
                'verification_status' => $status,
                'public_visibility' => $visible,
                'notes' => $status === 'needs_revision' ? 'Mohon konfirmasi ulang ke sekretaris OSIS.' : null,
                'registered_at' => Carbon::now()->addDays($daysAgo),
                'status_updated_at' => Carbon::now()->addDays($daysAgo),
                'status_updated_by' => $sekretaris->id,
                'created_by' => $sekretaris->id,
            ]);
        }

        Announcement::create([
            'event_id' => $activeEvent->id,
            'title' => 'Pembukaan Resmi Class Meeting Semester Ganjil 2026',
            'slug' => 'pembukaan-resmi-class-meeting-2026',
            'content' => "Halo seluruh siswa! Class Meeting Semester Ganjil 2026 resmi dibuka.\n\nSetiap ketua kelas dapat memeriksa status pendaftaran kelasnya pada menu Daftar Peserta (tab Rekap Per Kelas). Pastikan seluruh cabang lomba yang diikuti sudah tercatat sebelum periode pendaftaran ditutup.",
            'publication_status' => 'published',
            'published_at' => Carbon::now()->subDays(2),
            'created_by' => $sekretaris->id,
        ]);

        Announcement::create([
            'event_id' => $activeEvent->id,
            'competition_id' => $createdCompetitions[0]->id,
            'title' => 'Technical Meeting Cabang Futsal Antar Kelas',
            'slug' => 'technical-meeting-futsal-antar-kelas',
            'content' => "Diberitahukan kepada seluruh kapten tim Futsal Antar Kelas agar menghadiri Technical Meeting pada Jumat pukul 13.30 WIB di Aula Lantai 1.",
            'publication_status' => 'published',
            'published_at' => Carbon::now()->subDay(),
            'created_by' => $sekretaris->id,
        ]);

        RegistrationReport::create([
            'report_number' => 'RPT-20261128-0001',
            'reporter_name' => 'Bagas Mahendra',
            'reporter_class' => 'X TKJ 2',
            'competition_id' => $createdCompetitions[1]->id,
            'participant_reference' => 'Bagas Mahendra',
            'report_type' => 'name_missing',
            'description' => 'Saya sudah mendaftar lomba Desain Poster Digital mewakili kelas X TKJ 2, namun nama saya belum muncul di daftar peserta publik.',
            'contact_info' => 'Ketua Kelas X TKJ 2',
            'status' => 'new',
        ]);

        $report2 = RegistrationReport::create([
            'report_number' => 'RPT-20261127-0002',
            'reporter_name' => 'Citra Amelia',
            'reporter_class' => 'XI RPL 1',
            'competition_id' => $createdCompetitions[1]->id,
            'participant_reference' => 'Citra Amelia',
            'report_type' => 'wrong_class',
            'description' => 'Sebelumnya kelas saya tertulis X RPL 1, seharusnya XI RPL 1.',
            'status' => 'resolved',
        ]);

        ReportUpdate::create([
            'report_id' => $report2->id,
            'admin_id' => $sekretaris->id,
            'note' => 'Data kelas telah diperbarui menjadi XI RPL 1 dan sudah diverifikasi.',
            'status' => 'resolved',
        ]);

        ActivityLog::create([
            'admin_id' => $sekretaris->id,
            'activity_type' => 'event.created',
            'description' => 'Membuat kegiatan "Class Meeting Semester Ganjil 2026"',
            'subject_type' => Event::class,
            'subject_id' => $activeEvent->id,
        ]);
    }
}
