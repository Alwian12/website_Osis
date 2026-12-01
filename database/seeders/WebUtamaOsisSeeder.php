<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Article;
use App\Models\Division;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Models\OrganizationProfile;
use App\Models\WorkProgram;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class WebUtamaOsisSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $allPermissions = [
            'dashboard.view',
            'accounts.view',
            'accounts.manage',
            'roles.manage',
            'organization.view',
            'organization.manage',
            'programs.view',
            'programs.manage',
            'articles.view',
            'articles.create',
            'articles.publish',
            'galleries.view',
            'galleries.manage',
            'documents.view',
            'documents.upload',
            'documents.download',
            'documents.manage',
            'secretariat.view',
            'secretariat.manage',
            'reports.export',
            'archives.manage',
            'activity_logs.view',
            'settings.manage',
            'bullying.view',
            'bullying.manage',
            'finance.view',
            'finance.manage',
            'pembina.review',
        ];

        foreach ($allPermissions as $perm) {
            Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
        }

        $rolePermissions = [
            'super_admin' => $allPermissions,
            'ketua' => [
                'dashboard.view',
                'accounts.view',
                'organization.view',
                'programs.view',
                'articles.view',
                'articles.publish',
                'galleries.view',
                'documents.view',
                'documents.download',
                'secretariat.view',
                'finance.view',
                'reports.export',
                'activity_logs.view',
            ],
            'wakil_ketua' => [
                'dashboard.view',
                'organization.view',
                'programs.view',
                'programs.manage',
                'articles.view',
                'galleries.view',
                'documents.view',
                'documents.download',
                'secretariat.view',
                'finance.view',
                'reports.export',
                'activity_logs.view',
            ],
            'sekretaris' => [
                'dashboard.view',
                'organization.view',
                'organization.manage',
                'programs.view',
                'programs.manage',
                'articles.view',
                'articles.create',
                'articles.publish',
                'galleries.view',
                'galleries.manage',
                'documents.view',
                'documents.upload',
                'documents.download',
                'documents.manage',
                'secretariat.view',
                'secretariat.manage',
                'finance.view',
                'reports.export',
                'archives.manage',
                'activity_logs.view',
            ],
            'wakil_sekretaris' => [
                'dashboard.view',
                'organization.view',
                'organization.manage',
                'programs.view',
                'programs.manage',
                'articles.view',
                'articles.create',
                'articles.publish',
                'galleries.view',
                'galleries.manage',
                'documents.view',
                'documents.upload',
                'documents.download',
                'documents.manage',
                'secretariat.view',
                'secretariat.manage',
                'finance.view',
                'reports.export',
                'archives.manage',
                'activity_logs.view',
            ],
            'bendahara' => [
                'dashboard.view',
                'accounts.view',
                'organization.view',
                'programs.view',
                'articles.view',
                'galleries.view',
                'documents.view',
                'documents.download',
                'secretariat.view',
                'finance.view',
                'finance.manage',
                'activity_logs.view',
                'reports.export',
            ],
            'wakil_bendahara' => [
                'dashboard.view',
                'accounts.view',
                'organization.view',
                'programs.view',
                'articles.view',
                'galleries.view',
                'documents.view',
                'documents.download',
                'secretariat.view',
                'finance.view',
                'finance.manage',
                'activity_logs.view',
                'reports.export',
            ],
            'ketua_bidang' => [
                'dashboard.view',
                'programs.view',
                'programs.manage',
                'articles.view',
                'articles.create',
                'galleries.view',
                'galleries.manage',
                'finance.view',
            ],
            'anggota_bidang' => [
                'dashboard.view',
                'programs.view',
                'articles.view',
                'articles.create',
                'galleries.view',
                'galleries.manage',
                'finance.view',
            ],
            'guru_bk' => [
                'dashboard.view',
                'bullying.view',
                'bullying.manage',
            ],
            'pembina' => [
                'dashboard.view',
                'accounts.view',
                'organization.view',
                'programs.view',
                'articles.view',
                'galleries.view',
                'documents.view',
                'documents.download',
                'secretariat.view',
                'finance.view',
                'pembina.review',
                'reports.export',
                'activity_logs.view',
                'bullying.view',
                'bullying.manage',
            ],
        ];

        foreach ($rolePermissions as $roleName => $perms) {
            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($perms);
        }

        // Ensure Super Admin & Pembina accounts exist, and sync existing Ketua/Sekretaris roles
        $superAdmin = Admin::firstOrCreate(
            ['email' => 'superadmin@osis.sch.id'],
            [
                'name' => 'Super Admin OSIS',
                'password' => Hash::make('password123'),
                'role' => 'super_admin',
                'is_active' => true,
                'position_title' => 'Administrator Sistem OSIS',
            ]
        );
        $superAdmin->syncRoles(['super_admin']);

        $pembina = Admin::firstOrCreate(
            ['email' => 'pembina@osis.sch.id'],
            [
                'name' => 'Pembina OSIS SMKN 1 Air Putih',
                'password' => Hash::make('password123'),
                'role' => 'pembina',
                'is_active' => true,
                'position_title' => 'Pembina OSIS',
            ]
        );
        $pembina->syncRoles(['pembina']);

        $guruBk = Admin::firstOrCreate(
            ['email' => 'bk@osis.sch.id'],
            [
                'name' => 'Guru BK SMKN 1 Air Putih',
                'password' => Hash::make('bkosis2026'),
                'role' => 'guru_bk',
                'is_active' => true,
                'position_title' => 'Guru Bimbingan Konseling (BK)',
            ]
        );
        $guruBk->syncRoles(['guru_bk']);

        // Sync existing accounts cleanly without overwriting their passwords
        Admin::all()->each(function (Admin $admin) use ($rolePermissions) {
            if (array_key_exists($admin->role, $rolePermissions)) {
                $admin->syncRoles([$admin->role]);
            }
        });

        // Organization Profile
        OrganizationProfile::firstOrCreate(
            ['school_name' => 'SMK Negeri 1 Air Putih'],
            [
                'organization_name' => 'OSIS SMK Negeri 1 Air Putih',
                'tagline' => 'Aktif, Kreatif, Berkarakter, dan Berprestasi.',
                'about' => 'Organisasi Siswa Intra Sekolah (OSIS) SMK Negeri 1 Air Putih merupakan satu-satunya wadah organisasi siswa resmi di lingkungan sekolah yang berperan mengembangkan potensi kepemimpinan, kreativitas, solidaritas, serta prestasi akademik maupun non-akademik siswa.',
                'history' => "OSIS SMK Negeri 1 Air Putih berdiri seiring berdirinya sekolah sebagai mitra strategis bidang kesiswaan dalam membina karakter pelajar vokasi.\n\nDari masa ke masa, kepengurusan OSIS terus berinovasi menyelenggarakan berbagai program kerja mulai dari kegiatan keagamaan, LDKS, Class Meeting, PORSENI, bakti sosial, hingga transformasi digital administrasi organisasi.",
                'vision' => 'Mewujudkan OSIS yang aktif, kreatif, inovatif, dan bertanggung jawab dalam membangun lingkungan sekolah yang berkarakter, harmonis, serta berprestasi.',
                'mission' => "1. Menumbuhkan kepedulian terhadap lingkungan dan budaya hidup bersih.\n2. Meningkatkan kedisiplinan, tanggung jawab, dan karakter positif siswa.\n3. Mengembangkan kreativitas, literasi, serta potensi dan bakat peserta didik.\n4. Membangun lingkungan sekolah yang religius, harmonis, dan toleran.\n5. Mengoptimalkan media informasi dan komunikasi sekolah berbasis digital.",
                'objectives' => 'Membentuk kader pemimpin muda yang bertanggung jawab, kolaboratif, dan siap bersaing di era digital.',
                'duties_functions' => 'Merencanakan, melaksanakan, dan mengevaluasi program kerja kesiswaan; mengoordinasikan ekstrakurikuler; serta menyalurkan aspirasi siswa secara konstruktif.',
                'ad_art_summary' => "Anggaran Dasar dan Anggaran Rumah Tangga (AD/ART) OSIS SMK Negeri 1 Air Putih mengatur keanggotaan (seluruh siswa aktif), struktur kepengurusan (Pengurus Inti & Seksi Bidang), masa bakti kepengurusan 1 tahun pelajaran, mekanisme musyawarah, serta tata tertib administrasi dan pertanggungjawaban organisasi.",
                'address' => 'Jl. Lintas Sumatera, Air Putih, Kabupaten Batu Bara, Sumatera Utara',
                'email' => 'osis@smkn1airputih.sch.id',
                'phone' => '(0622) 000000',
                'instagram' => '@osis.smkn1airputih',
                'updated_by' => $superAdmin->id,
            ]
        );

        // Organization Period
        $period = OrganizationPeriod::firstOrCreate(
            ['name' => '2026/2027'],
            [
                'theme' => 'Kabinet Sinergi Vokasi',
                'start_year' => 2026,
                'end_year' => 2027,
                'is_current' => true,
            ]
        );

        // Divisions
        $divisionsSeed = [
            ['name' => 'Pengurus Inti (BPH)', 'slug' => 'pengurus-inti', 'description' => 'Ketua, Wakil Ketua, Sekretaris, dan Bendahara OSIS.', 'sort_order' => 1],
            ['name' => 'Sekbid 1 — Keimanan & Ketakwaan', 'slug' => 'sekbid-1-keimanan', 'description' => 'Pembinaan kegiatan keagamaan dan hari besar keagamaan.', 'sort_order' => 2],
            ['name' => 'Sekbid 2 — Budi Pekerti & Kedisiplinan', 'slug' => 'sekbid-2-kedisiplinan', 'description' => 'Penegakan tata tertib, upacara bendera, dan karakter siswa.', 'sort_order' => 3],
            ['name' => 'Sekbid 3 — Prestasi Akademik & Seni', 'slug' => 'sekbid-3-akademik-seni', 'description' => 'Pengembangan lomba akademik, literasi, dan kreativitas seni.', 'sort_order' => 4],
            ['name' => 'Sekbid 4 — Olahraga & Kesehatan', 'slug' => 'sekbid-4-olahraga', 'description' => 'Koordinasi Class Meeting, PORSENI, dan kegiatan jasmani.', 'sort_order' => 5],
            ['name' => 'Sekbid 5 — TIK, Humas & Publikasi', 'slug' => 'sekbid-5-tik-humas', 'description' => 'Pengelolaan media sosial, dokumentasi, dan sistem digital OSIS.', 'sort_order' => 6],
        ];

        $divs = [];
        foreach ($divisionsSeed as $d) {
            $divs[$d['slug']] = Division::firstOrCreate(['slug' => $d['slug']], $d);
        }

        // Seed Officers if empty
        if (OfficerProfile::count() === 0) {
            $officers = [
                ['pengurus-inti', 'Raka Pratama', 'Ketua OSIS', 'XI RPL 1', 'Memimpin organisasi, mengawasi pelaksanaan program kerja, dan mewakili OSIS.', 1],
                ['pengurus-inti', 'M. Iqbal Nasution', 'Wakil Ketua OSIS', 'XI TKJ 1', 'Mendampingi Ketua OSIS dan mengoordinasikan seluruh Seksi Bidang.', 2],
                ['pengurus-inti', 'Nadia Kusuma', 'Sekretaris OSIS', 'XI RPL 2', 'Mengelola administrasi, surat-menyurat, data perlombaan, dan arsip organisasi.', 3],
                ['pengurus-inti', 'Aulia Putri', 'Bendahara OSIS', 'XI AKL 1', 'Mengelola pencatatan kas, anggaran kegiatan, dan laporan keuangan OSIS.', 4],
                ['sekbid-4-olahraga', 'Dimas Anggara', 'Ketua Sekbid 4 (Olahraga)', 'XI TKJ 2', 'Mengoordinasikan turnamen olahraga antar kelas dan kegiatan kebugaran.', 5],
                ['sekbid-5-tik-humas', 'Citra Amelia', 'Ketua Sekbid 5 (TIK & Publikasi)', 'XI RPL 1', 'Mengelola publikasi berita, dokumentasi foto, dan media informasi OSIS.', 6],
            ];

            foreach ($officers as [$divSlug, $name, $pos, $cls, $resp, $order]) {
                OfficerProfile::create([
                    'period_id' => $period->id,
                    'division_id' => $divs[$divSlug]->id,
                    'full_name' => $name,
                    'position_title' => $pos,
                    'class_name' => $cls,
                    'responsibilities' => $resp,
                    'sort_order' => $order,
                    'is_public' => true,
                ]);
            }
        }

        // Seed Work Programs if empty
        if (WorkProgram::count() === 0) {
            $programs = [
                [
                    'division' => 'sekbid-4-olahraga',
                    'name' => 'Class Meeting Semester Ganjil 2026',
                    'slug' => 'class-meeting-semester-ganjil-2026',
                    'description' => 'Rangkaian lomba olahraga, desain, cerdas cermat, dan e-sports antar kelas SMK Negeri 1 Air Putih.',
                    'objectives' => 'Mempererat solidaritas antar jurusan dan menyalurkan bakat non-akademik siswa.',
                    'pic_name' => 'Dimas Anggara',
                    'target_date' => Carbon::now()->addDays(10)->toDateString(),
                    'progress_percent' => 75,
                    'status' => 'in_progress',
                    'is_featured' => true,
                ],
                [
                    'division' => 'sekbid-5-tik-humas',
                    'name' => 'Digitalisasi Portal & Kesekretariatan OSIS',
                    'slug' => 'digitalisasi-portal-osis',
                    'description' => 'Pengembangan Web Utama OSIS untuk transparansi program kerja, informasi lomba, dan arsip digital.',
                    'objectives' => 'Mengurangi kesalahan pencatatan manual dan mempermudah akses informasi seluruh siswa.',
                    'pic_name' => 'Nadia Kusuma & Citra Amelia',
                    'target_date' => Carbon::now()->addDays(20)->toDateString(),
                    'progress_percent' => 90,
                    'status' => 'in_progress',
                    'is_featured' => true,
                ],
                [
                    'division' => 'sekbid-1-keimanan',
                    'name' => 'Peringatan Hari Besar Keagamaan & Jumat Berkah',
                    'slug' => 'jumat-berkah-dan-phbi',
                    'description' => 'Program rutin pembinaan kerohanian dan aksi sosial berbagi di lingkungan sekolah.',
                    'objectives' => 'Membentuk karakter religius dan kepedulian sosial pelajar SMK.',
                    'pic_name' => 'Pengurus Sekbid 1',
                    'target_date' => Carbon::now()->addMonths(2)->toDateString(),
                    'progress_percent' => 40,
                    'status' => 'in_progress',
                    'is_featured' => true,
                ],
                [
                    'division' => 'sekbid-2-kedisiplinan',
                    'name' => 'Latihan Dasar Kepemimpinan Siswa (LDKS) 2027',
                    'slug' => 'ldks-2027',
                    'description' => 'Pembekalan kepemimpinan, manajemen organisasi, dan public speaking bagi calon pengurus OSIS baru.',
                    'objectives' => 'Menyiapkan estafet kepengurusan OSIS periode berikutnya.',
                    'pic_name' => 'M. Iqbal Nasution',
                    'target_date' => Carbon::now()->addMonths(4)->toDateString(),
                    'progress_percent' => 15,
                    'status' => 'planned',
                    'is_featured' => false,
                ],
            ];

            foreach ($programs as $p) {
                $divSlug = $p['division'];
                unset($p['division']);
                WorkProgram::create([
                    ...$p,
                    'period_id' => $period->id,
                    'division_id' => $divs[$divSlug]->id,
                    'is_public' => true,
                    'created_by' => $superAdmin->id,
                ]);
            }
        }

        // Seed Articles if empty
        if (Article::count() === 0) {
            Article::create([
                'title' => 'OSIS SMK Negeri 1 Air Putih Resmi Luncurkan Portal Digital Terintegrasi',
                'slug' => 'osis-smkn1-air-putih-luncurkan-portal-digital',
                'category' => 'berita',
                'excerpt' => 'Seluruh informasi profil organisasi, program kerja, pengumuman, hingga pemantauan pendaftaran lomba per kelas kini dapat diakses dalam satu portal resmi.',
                'content' => "OSIS SMK Negeri 1 Air Putih resmi meluncurkan Web Utama OSIS sebagai pusat informasi dan administrasi digital organisasi.\n\nMelalui platform ini, seluruh siswa, guru, dan warga sekolah dapat mengakses profil OSIS, struktur kepengurusan, perkembangan program kerja, berita kegiatan, serta mengecek status pendaftaran perlombaan per kelas secara transparan.\n\nBagi pengurus OSIS, sistem ini juga menyediakan dashboard internal dengan akun masing-masing pengurus sehingga koordinasi antar-bidang dan penyimpanan arsip organisasi menjadi lebih aman dan tertib.",
                'author_id' => $superAdmin->id,
                'status' => 'published',
                'published_at' => Carbon::now()->subDays(1),
            ]);

            Article::create([
                'title' => 'Tips Mempersiapkan Tim Kelas Menghadapi Class Meeting Semester Ganjil',
                'slug' => 'tips-mempersiapkan-tim-kelas-class-meeting',
                'category' => 'artikel',
                'excerpt' => 'Koordinasi sejak awal bersama ketua kelas dan pengecekan daftar peserta di portal OSIS menjadi kunci kelancaran lomba antar kelas.',
                'content' => "Menjelang pelaksanaan Class Meeting Semester Ganjil 2026, seluruh kelas diharapkan mulai menyiapkan perwakilan terbaiknya untuk setiap cabang lomba.\n\nPastikan ketua kelas memeriksa batas maksimal tim per kelas, jadwal technical meeting, serta mengecek menu Rekap Per Kelas pada halaman Daftar Peserta agar tidak ada kelas yang terlewat.",
                'author_id' => $superAdmin->id,
                'status' => 'published',
                'published_at' => Carbon::now()->subHours(12),
            ]);
        }
    }
}

