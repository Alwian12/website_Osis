import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';

const ERROR_META: Record<number, { title: string; description: string }> = {
    403: {
        title: 'Akses Ditolak',
        description: 'Anda tidak memiliki izin untuk membuka halaman ini.',
    },
    404: {
        title: 'Halaman Tidak Ditemukan',
        description: 'Halaman, cabang lomba, atau pengumuman yang Anda cari tidak tersedia atau telah diarsipkan.',
    },
    429: {
        title: 'Terlalu Banyak Permintaan',
        description: 'Mohon tunggu beberapa saat sebelum mencoba kembali.',
    },
    500: {
        title: 'Terjadi Gangguan Sistem',
        description: 'Maaf, terjadi kendala internal pada server. Silakan coba beberapa saat lagi.',
    },
    503: {
        title: 'Sedang Dalam Pemeliharaan',
        description: 'Website Resmi OSIS SMK Negeri 1 Air Putih sedang diperbarui. Silakan kembali sebentar lagi.',
    },
};

export default function ErrorPage({ status = 404 }: { status?: number }) {
    const meta = ERROR_META[status] || ERROR_META[404];

    return (
        <PublicLayout>
            <Head title={`${status} — ${meta.title}`} />
            <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
                    <ShieldAlert className="h-7 w-7" />
                </div>
                <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-sage-700">
                    Error {status}
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#26354B]">{meta.title}</h1>
                <p className="mt-3 text-sm leading-relaxed text-[#34465B]">{meta.description}</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link
                        href="/"
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-sage-600 px-5 text-xs font-semibold text-white transition hover:bg-sage-700"
                    >
                        <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
                    </Link>
                    <Link
                        href="/lomba"
                        className="inline-flex h-10 items-center rounded-xl border border-[#C9D3DE] bg-white px-5 text-xs font-semibold text-[#26354B] transition hover:bg-[#E7ECF1]"
                    >
                        Lihat Cabang Lomba
                    </Link>
                </div>
            </div>
        </PublicLayout>
    );
}

