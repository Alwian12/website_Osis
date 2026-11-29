import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    Briefcase,
    Camera,
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    Sparkles,
    User,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Card } from '@/components/ui/primitives';
import { formatDate, storageUrl } from '@/lib/utils';

interface SekbidDashboardProps {
    divisionName: string;
    isKetuaBidang: boolean;
    officerProfile?: {
        full_name: string;
        position_title: string;
        class_name?: string | null;
        hobby?: string | null;
        responsibilities?: string | null;
        photo?: string | null;
    } | null;
    programStats: {
        total: number;
        approved: number;
        pending: number;
    };
    recentPrograms: Array<{
        id: number;
        name: string;
        status: string;
        progress_percent: number;
        is_public: boolean;
        target_date?: string | null;
    }>;
    galleryStats: {
        total: number;
        approved: number;
        pending: number;
    };
    recentGalleries: Array<{
        id: number;
        title: string;
        category: string;
        image_path: string;
        is_public: boolean;
        activity_date?: string | null;
    }>;
}

export default function SekbidDashboard({
    divisionName,
    isKetuaBidang,
    officerProfile,
    programStats,
    recentPrograms,
    galleryStats,
    recentGalleries,
}: SekbidDashboardProps) {
    const photoUrl = storageUrl(officerProfile?.photo);

    const profileChecklist = [
        { label: 'Foto Potret 3:4', done: Boolean(officerProfile?.photo) },
        { label: 'Kelas / Jurusan', done: Boolean(officerProfile?.class_name) },
        { label: 'Hobi', done: Boolean(officerProfile?.hobby) },
        { label: 'Visi & Moto Pribadi', done: Boolean(officerProfile?.responsibilities) },
    ];
    const completedCount = profileChecklist.filter((c) => c.done).length;

    return (
        <AdminLayout title="Dashboard Seksi Bidang" breadcrumb="Ruang Sekbid">
            <Head title="Dashboard Seksi Bidang" />

            <div className="space-y-6">
                {/* Welcome Banner */}
                <div className="overflow-hidden rounded-3xl border border-[#B5A58A]/35 bg-[#26354B] p-6 text-[#F7F8FA] shadow-elevated sm:p-8">
                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                        <div className="flex items-center gap-4">
                            <div className="h-16 w-14 shrink-0 overflow-hidden rounded-2xl border border-[#B5A58A]/50 bg-[#34465B]">
                                {photoUrl ? (
                                    <img
                                        src={photoUrl}
                                        alt={officerProfile?.full_name || 'Pengurus'}
                                        className="h-full w-full object-cover object-top"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-[#DCE3EA]/70">
                                        <User className="h-7 w-7" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B5A58A]/45 bg-[#B5A58A]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B5A58A]">
                                    <Sparkles className="h-3 w-3" />
                                    {isKetuaBidang ? 'Ketua Seksi Bidang' : 'Anggota Seksi Bidang'}
                                </span>
                                <h2 className="mt-1.5 text-xl font-extrabold text-[#F7F8FA] sm:text-2xl">
                                    Halo, {officerProfile?.full_name || 'Pengurus OSIS'}!
                                </h2>
                                <p className="mt-0.5 text-xs text-[#DCE3EA]/80">{divisionName}</p>
                            </div>
                        </div>

                        <Link
                            href="/admin/pengaturan"
                            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#607D9B] px-4 text-xs font-bold text-[#F7F8FA] transition hover:bg-[#4C6682]"
                        >
                            <Camera className="h-4 w-4" />
                            Atur Foto, Hobi &amp; Profil ({completedCount}/4)
                        </Link>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                        {profileChecklist.map((c) => (
                            <span
                                key={c.label}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                    c.done
                                        ? 'bg-emerald-500/20 text-emerald-200'
                                        : 'bg-white/10 text-[#DCE3EA]/75'
                                }`}
                            >
                                {c.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                                {c.label}
                            </span>
                        ))}
                    </div>
                </div>

                {/* 2 Main Workspace Cards: Program Kerja Sekbid & Bukti Dokumentasi */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Program Kerja Sekbid */}
                    <Card className="flex flex-col justify-between p-6">
                        <div>
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DCE3EA] text-[#26354B]">
                                        <Briefcase className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-extrabold text-[#26354B]">Program Kerja Sekbid</h3>
                                        <p className="text-xs text-[#718096]">
                                            {isKetuaBidang
                                                ? 'Anda dapat mengajukan & memperbarui proker Sekbid Anda.'
                                                : 'Pantau daftar dan progres proker Sekbid Anda.'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                                <div className="rounded-xl bg-[#E7ECF1] p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-[#26354B]">
                                        {programStats.total}
                                    </p>
                                    <p className="text-[11px] text-[#718096]">Total Proker</p>
                                </div>
                                <div className="rounded-xl bg-emerald-50 p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-emerald-700">
                                        {programStats.approved}
                                    </p>
                                    <p className="text-[11px] text-emerald-700">Di-ACC Tayang</p>
                                </div>
                                <div className="rounded-xl bg-amber-50 p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-amber-700">
                                        {programStats.pending}
                                    </p>
                                    <p className="text-[11px] text-amber-700">Menunggu ACC</p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2.5">
                                {recentPrograms.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-[#C9D3DE] p-4 text-center text-xs text-[#718096]">
                                        Belum ada program kerja untuk Sekbid ini.
                                    </p>
                                ) : (
                                    recentPrograms.map((p) => (
                                        <div
                                            key={p.id}
                                            className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE3EA] bg-white px-3.5 py-2.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-[#26354B]">{p.name}</p>
                                                <p className="text-[11px] text-[#718096]">
                                                    Progres {p.progress_percent}%
                                                    {p.target_date ? ` • ${formatDate(p.target_date)}` : ''}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                    p.is_public
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {p.is_public ? 'Tayang' : 'Menunggu ACC'}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <Link
                            href="/admin/program-kerja"
                            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#607D9B] px-4 text-xs font-bold text-[#F7F8FA] transition hover:bg-[#4C6682]"
                        >
                            {isKetuaBidang ? 'Kelola & Ajukan Proker Sekbid' : 'Lihat Program Kerja Sekbid'}
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </Card>

                    {/* Bukti Dokumentasi Kegiatan */}
                    <Card className="flex flex-col justify-between p-6">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DCE3EA] text-[#26354B]">
                                    <ImageIcon className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-[#26354B]">Bukti Dokumentasi Kegiatan</h3>
                                    <p className="text-xs text-[#718096]">
                                        Unggah foto kegiatan Sekbid. Setelah di-ACC Sekretaris, foto otomatis tampil di web publik.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                                <div className="rounded-xl bg-[#E7ECF1] p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-[#26354B]">
                                        {galleryStats.total}
                                    </p>
                                    <p className="text-[11px] text-[#718096]">Total Foto</p>
                                </div>
                                <div className="rounded-xl bg-emerald-50 p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-emerald-700">
                                        {galleryStats.approved}
                                    </p>
                                    <p className="text-[11px] text-emerald-700">Di-ACC Tayang</p>
                                </div>
                                <div className="rounded-xl bg-amber-50 p-3">
                                    <p className="tabular-nums text-xl font-extrabold text-amber-700">
                                        {galleryStats.pending}
                                    </p>
                                    <p className="text-[11px] text-amber-700">Menunggu ACC</p>
                                </div>
                            </div>

                            <div className="mt-5">
                                {recentGalleries.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-[#C9D3DE] p-4 text-center text-xs text-[#718096]">
                                        Belum ada bukti dokumentasi yang diunggah Sekbid ini.
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2.5">
                                        {recentGalleries.slice(0, 3).map((g) => (
                                            <div key={g.id} className="relative overflow-hidden rounded-xl border border-[#DCE3EA]">
                                                <img
                                                    src={storageUrl(g.image_path) || ''}
                                                    alt={g.title}
                                                    className="h-24 w-full object-cover"
                                                />
                                                <span
                                                    className={`absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                                        g.is_public
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-amber-500 text-white'
                                                    }`}
                                                >
                                                    {g.is_public ? 'ACC' : 'Pending'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <Link
                            href="/admin/dokumentasi"
                            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#26354B] px-4 text-xs font-bold text-[#F7F8FA] transition hover:bg-[#34465B]"
                        >
                            Unggah Bukti Dokumentasi
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}

