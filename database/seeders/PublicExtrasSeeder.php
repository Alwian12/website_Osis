<?php

namespace Database\Seeders;

use App\Models\Extracurricular;
use App\Models\Poll;
use App\Models\PollOption;
use Illuminate\Database\Seeder;

class PublicExtrasSeeder extends Seeder
{
    public function run(): void
    {
        $ekskuls = [
            [
                'slug' => 'pramuka',
                'name' => 'Pramuka Ambalan SMKN 1 Air Putih',
                'category' => 'Kepemimpinan & Disiplin',
                'coach_name' => 'Pembina Pramuka SMKN 1 Air Putih',
                'schedule' => 'Sabtu, 14.00 – 16.30 WIB',
                'location' => 'Lapangan Utama Sekolah',
                'contact_info' => 'Sekretariat OSIS / Sanggar Pramuka',
                'description' => 'Membentuk karakter disiplin, kepemimpinan, kemandirian, dan keterampilan kepramukaan melalui kegiatan perkemahan dan bakti sosial.',
                'achievements' => 'Aktif mengikuti Jambore & Raimuna tingkat Kabupaten Batu Bara.',
                'sort_order' => 1,
            ],
            [
                'slug' => 'paskibra',
                'name' => 'Paskibra SMKN 1 Air Putih',
                'category' => 'Kepemimpinan & Disiplin',
                'coach_name' => 'Pembina Paskibra',
                'schedule' => 'Selasa & Kamis, 15.30 – 17.30 WIB',
                'location' => 'Lapangan Upacara SMKN 1 Air Putih',
                'contact_info' => 'Ruang Kesiswaan',
                'description' => 'Pasukan Pengibar Bendera yang melatih baris-berbaris (PBB), kekompakan tim, serta wawasan kebangsaan.',
                'achievements' => 'Rutin mengirimkan perwakilan Paskibraka tingkat Kecamatan & Kabupaten.',
                'sort_order' => 2,
            ],
            [
                'slug' => 'pmr-wira',
                'name' => 'Palang Merah Remaja (PMR Wira)',
                'category' => 'Kemanusiaan & Lingkungan',
                'coach_name' => 'Pembina PMR / UKS',
                'schedule' => 'Rabu, 15.00 – 17.00 WIB',
                'location' => 'Ruang UKS SMKN 1 Air Putih',
                'contact_info' => 'Ruang UKS',
                'description' => 'Pelatihan pertolongan pertama (P3K), kesiapsiagaan bencana, kesehatan remaja, dan tim medis kegiatan sekolah.',
                'achievements' => 'Tim medis aktif seluruh upacara & perlombaan sekolah.',
                'sort_order' => 3,
            ],
            [
                'slug' => 'rohis',
                'name' => 'Rohani Islam (Rohis)',
                'category' => 'Keagamaan',
                'coach_name' => 'Guru PAI SMKN 1 Air Putih',
                'schedule' => 'Jumat, 13.30 – 15.30 WIB',
                'location' => 'Mushola SMKN 1 Air Putih',
                'contact_info' => 'Sekbid 1 OSIS / Mushola',
                'description' => 'Kajian keislaman remaja, tahsin Al-Qur\'an, hadroh/marawis, serta panitia Peringatan Hari Besar Islam (PHBI).',
                'achievements' => 'Penyelenggara Pesantren Kilat & Lomba MTQ antar kelas.',
                'sort_order' => 4,
            ],
            [
                'slug' => 'futsal-olahraga',
                'name' => 'Futsal & Olahraga Prestasi',
                'category' => 'Olahraga',
                'coach_name' => 'Guru PJOK SMKN 1 Air Putih',
                'schedule' => 'Senin & Kamis, 15.30 – 17.30 WIB',
                'location' => 'Lapangan Futsal Sekolah',
                'contact_info' => 'Sekbid 3 & 5 OSIS',
                'description' => 'Pembinaan fisik, teknik permainan futsal, voli, dan bulu tangkis untuk menghadapi turnamen antar pelajar.',
                'achievements' => 'Finalis turnamen futsal antar SMK se-Kabupaten Batu Bara.',
                'sort_order' => 5,
            ],
            [
                'slug' => 'it-club-coding',
                'name' => 'IT Club, Desain & Jurnalistik',
                'category' => 'Teknologi & Vokasi',
                'coach_name' => 'Guru Produktif RPL / TKJ',
                'schedule' => 'Jumat, 14.30 – 16.30 WIB',
                'location' => 'Laboratorium Komputer RPL',
                'contact_info' => 'Sekbid 6 OSIS (TIK)',
                'description' => 'Wadah pengembangan web, desain grafis, fotografi, videografi, dan persiapan Lomba Kompetensi Siswa (LKS) bidang IT.',
                'achievements' => 'Kontributor liputan dokumentasi & pengembangan media digital OSIS.',
                'sort_order' => 6,
            ],
        ];

        foreach ($ekskuls as $item) {
            Extracurricular::firstOrCreate(
                ['slug' => $item['slug']],
                [...$item, 'is_active' => true]
            );
        }

        if (Poll::count() === 0) {
            $poll = Poll::create([
                'title' => 'Cabang Lomba Tambahan Favorit untuk Class Meeting Berikutnya?',
                'description' => 'Bantu OSIS SMK Negeri 1 Air Putih memilih cabang lomba tambahan yang paling kamu tunggu! Setiap perangkat dapat memberikan 1 suara.',
                'is_active' => true,
                'ends_at' => now()->addDays(30),
            ]);

            $options = [
                'Turnamen Mobile Legends / E-Sports Antar Kelas',
                'Lomba Futsal & Voli Putri/Putra',
                'Lomba Fotografi & Konten Reels Sekolah',
                'Akustik, Tari Tradisional & Pentas Seni',
            ];

            foreach ($options as $i => $label) {
                PollOption::create([
                    'poll_id' => $poll->id,
                    'label' => $label,
                    'sort_order' => $i + 1,
                ]);
            }
        }
    }
}

