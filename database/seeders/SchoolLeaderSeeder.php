<?php

namespace Database\Seeders;

use App\Models\SchoolLeader;
use Illuminate\Database\Seeder;

class SchoolLeaderSeeder extends Seeder
{
    public function run(): void
    {
        $leaders = [
            [
                'role_key' => 'kepsek',
                'tier_label' => 'Pelindung & Penanggung Jawab',
                'role_title' => 'Kepala Sekolah',
                'full_name' => 'Hendra Robertho Siregar, S.Kom, M.Pd',
                'unit' => 'Kepala SMK Negeri 1 Air Putih',
                'photo' => '/images/leadership/kepala-sekolah.webp',
                'quote' => 'Mendorong OSIS menjadi wadah pembinaan karakter, kepemimpinan, dan prestasi pelajar vokasi yang unggul.',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'role_key' => 'kesiswaan',
                'tier_label' => 'Pengarah Bidang Kesiswaan',
                'role_title' => 'Waka Kesiswaan',
                'full_name' => 'Rizal Amin, S.Pd.I',
                'unit' => 'Wakil Kepala Sekolah Bidang Kesiswaan',
                'photo' => '/images/leadership/waka-kesiswaan.webp',
                'quote' => 'Mengawal kedisiplinan, kreativitas, dan sinergi seluruh kegiatan kesiswaan serta ekstrakurikuler sekolah.',
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'role_key' => 'pembina',
                'tier_label' => 'Pembina Organisasi',
                'role_title' => 'Pembina OSIS',
                'full_name' => 'Aryo Pratama, S.Kom',
                'unit' => 'Pembina OSIS Masa Bakti 2026/2027',
                'photo' => '/images/leadership/pembina-osis.webp',
                'quote' => 'Mendampingi perencanaan program kerja, tata kelola organisasi, dan aspirasi siswa secara aktif dan terbuka.',
                'sort_order' => 3,
                'is_active' => true,
            ],
        ];

        foreach ($leaders as $row) {
            SchoolLeader::firstOrCreate(
                ['role_key' => $row['role_key']],
                $row
            );
        }
    }
}

