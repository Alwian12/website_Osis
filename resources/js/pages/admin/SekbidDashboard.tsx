import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Briefcase,
    Camera,
    CheckCircle2,
    Clock,
    Crown,
    Image as ImageIcon,
    Newspaper,
    User,
    Users,
    Wallet,
    CalendarCheck2,
    Plus,
    MessageSquareQuote,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Card } from '@/components/ui/primitives';
import { SharedPageProps } from '@/types';
import { formatDate, storageUrl } from '@/lib/utils';

interface TeamMemberRow {
    id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    photo?: string | null;
    profile_complete: number;
    uploads_count: number;
    articles_count: number;
    attendance_hadir: number;
    attendance_total: number;
    attendance_rate: number | null;
}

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
        avg_progress: number;
    };
    recentPrograms: Array<{
        id: number;
        name: string;
        status: string;
        progress_percent: number;
        is_public: boolean;
        target_date?: string | null;
        pic_name?: string | null;
        pembina_status?: string | null;
        pembina_note?: string | null;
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
        uploader?: { id: number; name: string } | null;
    }>;
    articleStats: {
        total: number;
        published: number;
        pending: number;
    };
    recentArticles: Array<{
        id: number;
        title: string;
        category: string;
        status: string;
        created_at: string;
        author?: { id: number; name: string } | null;
    }>;
    personalStats: {
        my_uploads_total: number;
        my_uploads_approved: number;
        my_uploads_pending: number;
        my_articles_total: number;
        my_articles_published: number;
        my_articles_pending: number;
        attendance: {
            hadir: number;
            izin: number;
            sakit: number;
            alfa: number;
            total: number;
            rate: number | null;
        };
        current_due: {
            month_label: string;
            status: 'paid' | 'unpaid' | 'exempt';
            amount: number;
        };
    };
    teamMembers: TeamMemberRow[];
    coordinator?: {
        full_name: string;
        position_title: string;
        class_name?: string | null;
        photo?: string | null;
    } | null;
}

export default function SekbidDashboard({
    divisionName,
    isKetuaBidang,
    officerProfile,
    programStats,
    recentPrograms,
    galleryStats,
    recentGalleries,
    articleStats,
    recentArticles,
    personalStats,
    teamMembers,
    coordinator,
}: SekbidDashboardProps) {
    const { props } = usePage<SharedPageProps>();
    const admin = props.auth?.admin;
    const portalBase = `/${admin?.portal_prefix || 'sekbid'}`;
    const photoUrl = storageUrl(officerProfile?.photo);
    const coordinatorPhoto = storageUrl(coordinator?.photo);

    const profileChecklist = [
        { label: 'Foto Potret 3:4', done: Boolean(officerProfile?.photo) },
        { label: 'Kelas / Jurusan', done: Boolean(officerProfile?.class_name) },
        { label: 'Hobi', done: Boolean(officerProfile?.hobby) },
        { label: 'Visi & Moto Pribadi', done: Boolean(officerProfile?.responsibilities) },
    ];
    const completedCount = profileChecklist.filter((c) => c.done).length;

    return (
        <AdminLayout
            title={isKetuaBidang ? 'Dashboard Koordinator Ketua Sekbid' : 'Dashboard Anggota Seksi Bidang'}
            breadcrumb={isKetuaBidang ? 'Koordinator Sekbid' : 'Ruang Anggota Sekbid'}
            actions={
                isKetuaBidang ? (
                    <Link
                        href={`${portalBase}/program-kerja`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                        <Plus className="h-3.5 w-3.5 text-[#F4C430]" /> Kelola Proker Bidang
                    </Link>
                ) : (
                    <Link
                        href={`${portalBase}/dokumentasi`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                        <Camera className="h-3.5 w-3.5 text-[#F4C430]" /> Setor Dokumentasi
                    </Link>
                )
            }
        >
            <Head title={isKetuaBidang ? 'Dashboard Ketua Sekbid' : 'Dashboard Anggota Sekbid'} />

            <div className="space-y-6">
                {/* Distinct Role Header Banner */}
                <div
                    className={`overflow-hidden rounded-2xl border p-6 shadow-sm sm:p-7 ${
                        isKetuaBidang
                            ? 'border-[#F4C430]/40 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-900'
                    }`}
                >
                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                        <div className="flex items-center gap-4">
                            <div
                                className={`h-16 w-14 shrink-0 overflow-hidden rounded-2xl border ${
                                    isKetuaBidang
                                        ? 'border-[#F4C430]/50 bg-slate-800'
                                        : 'border-slate-200 bg-slate-100'
                                }`}
                            >
                                {photoUrl ? (
                                    <img
                                        src={photoUrl}
                                        alt={officerProfile?.full_name || 'Pengurus'}
                                        className="h-full w-full object-cover object-top"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                                        <User className="h-7 w-7" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                        isKetuaBidang
                                            ? 'border-[#F4C430]/50 bg-[#F4C430]/15 text-[#F4C430]'
                                            : 'border-sky-200 bg-sky-50 text-sky-700'
                                    }`}
                                >
                                    {isKetuaBidang ? <Crown className="h-3 w-3" /> : <User className="h-3 w-3" />}
                                    {isKetuaBidang
                                        ? 'Mode Koordinator • Ketua Sekbid'
                                        : 'Mode Pelaksana • Anggota Sekbid'}
                                </span>
                                <h2
                                    className={`font-display mt-1.5 text-xl font-extrabold sm:text-2xl ${
                                        isKetuaBidang ? 'text-white' : 'text-slate-900'
                                    }`}
                                >
                                    Halo, {officerProfile?.full_name || admin?.name}!
                                </h2>
                                <p
                                    className={`mt-0.5 text-xs ${
                                        isKetuaBidang ? 'text-slate-300' : 'text-slate-500'
                                    }`}
                                >
                                    {divisionName}
                                    {isKetuaBidang
                                        ? ' • Anda mengelola program kerja & memantau keaktifan tim bidang Anda.'
                                        : ' • Pantau target bidang, setor bukti dokumentasi, dan tulis draf liputan kegiatan.'}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Link
                                href={`${portalBase}/pengaturan`}
                                className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
                                    isKetuaBidang
                                        ? 'bg-[#F4C430] text-slate-950 hover:bg-[#e5b520]'
                                        : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                }`}
                            >
                                <Camera className="h-4 w-4" />
                                Profil &amp; Foto ({completedCount}/4)
                            </Link>
                        </div>
                    </div>

                    <div
                        className={`mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${
                            isKetuaBidang ? 'border-white/10' : 'border-slate-100'
                        }`}
                    >
                        <div className="flex flex-wrap gap-2">
                            {profileChecklist.map((c) => (
                                <span
                                    key={c.label}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                        c.done
                                            ? isKetuaBidang
                                                ? 'bg-emerald-500/20 text-emerald-200'
                                                : 'bg-emerald-50 text-emerald-700'
                                            : isKetuaBidang
                                              ? 'bg-white/10 text-slate-300'
                                              : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    {c.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                                    {c.label}
                                </span>
                            ))}
                        </div>

                        {!isKetuaBidang && coordinator && (
                            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
                                <div className="h-7 w-7 overflow-hidden rounded-full bg-slate-200">
                                    {coordinatorPhoto ? (
                                        <img
                                            src={coordinatorPhoto}
                                            alt={coordinator.full_name}
                                            className="h-full w-full object-cover object-top"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                                            <Crown className="h-3.5 w-3.5" />
                                        </div>
                                    )}
                                </div>
                                <div className="text-[11px] leading-tight">
                                    <span className="block font-semibold text-slate-400">Koordinator Bidang</span>
                                    <span className="font-bold text-slate-800">{coordinator.full_name}</span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ===================================================================== */}
                {/* KETUA SEKBID VIEW — COORDINATOR METRICS + TEAM MONITORING PANEL       */}
                {/* ===================================================================== */}
                {isKetuaBidang ? (
                    <>
                        {/* 4 Coordinator KPI Cards */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card className="p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-500">Progres Rata-Rata Bidang</span>
                                    <Briefcase className="h-4 w-4 text-amber-600" />
                                </div>
                                <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                    {programStats.avg_progress}%
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                    {programStats.total} proker ({programStats.approved} tayang, {programStats.pending} pending)
                                </p>
                            </Card>

                            <Card className="p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-500">Tim Anggota Bidang</span>
                                    <Users className="h-4 w-4 text-slate-700" />
                                </div>
                                <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                    {teamMembers.length} Orang
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                    {teamMembers.filter((m) => m.profile_complete === 4).length} profil lengkap 4/4
                                </p>
                            </Card>

                            <Card className="p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-500">Dokumentasi Bidang</span>
                                    <ImageIcon className="h-4 w-4 text-emerald-600" />
                                </div>
                                <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                    {galleryStats.total} Foto
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                    {galleryStats.approved} di-ACC • {galleryStats.pending} menunggu ACC
                                </p>
                            </Card>

                            <Card className="p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-slate-500">Draf Berita Bidang</span>
                                    <Newspaper className="h-4 w-4 text-sky-600" />
                                </div>
                                <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                    {articleStats.total} Artikel
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-500">
                                    {articleStats.published} terbit • {articleStats.pending} draf/review
                                </p>
                            </Card>
                        </div>

                        {/* Exclusive Coordinator Panel: Team Members Monitoring */}
                        <Card className="p-5">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                        <Users className="h-4 w-4 text-amber-600" />
                                        Pantauan Tim Anggota {divisionName}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Khusus Ketua Sekbid — pantau kelengkapan profil, setoran dokumentasi, draf berita, dan kehadiran rapat anggota bidang Anda.
                                    </p>
                                </div>
                                <span className="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
                                    Akses Khusus Ketua Sekbid
                                </span>
                            </div>

                            {teamMembers.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500">
                                    Belum ada data anggota terdaftar pada bidang ini.
                                </p>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full text-left text-xs">
                                        <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                                            <tr>
                                                <th className="px-3.5 py-2.5">Pengurus</th>
                                                <th className="px-3.5 py-2.5">Kelengkapan Profil</th>
                                                <th className="px-3.5 py-2.5 text-center">Foto Disetor</th>
                                                <th className="px-3.5 py-2.5 text-center">Draf Berita</th>
                                                <th className="px-3.5 py-2.5 text-right">Kehadiran Rapat</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200">
                                            {teamMembers.map((member) => {
                                                const avatar = storageUrl(member.photo);
                                                return (
                                                    <tr key={member.id} className="hover:bg-slate-50/70">
                                                        <td className="px-3.5 py-2.5">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                                                                    {avatar ? (
                                                                        <img
                                                                            src={avatar}
                                                                            alt={member.full_name}
                                                                            className="h-full w-full object-cover object-top"
                                                                        />
                                                                    ) : (
                                                                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                                                                            <User className="h-3.5 w-3.5" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div>
                                                                    <p className="font-bold text-slate-900">
                                                                        {member.full_name}
                                                                    </p>
                                                                    <p className="text-[11px] text-slate-500">
                                                                        {member.position_title}
                                                                        {member.class_name ? ` • ${member.class_name}` : ''}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-3.5 py-2.5">
                                                            <div className="flex items-center gap-2">
                                                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200">
                                                                    <div
                                                                        className={`h-full rounded-full ${
                                                                            member.profile_complete === 4
                                                                                ? 'bg-emerald-500'
                                                                                : 'bg-amber-500'
                                                                        }`}
                                                                        style={{ width: `${(member.profile_complete / 4) * 100}%` }}
                                                                    />
                                                                </div>
                                                                <span className="font-mono text-[11px] font-semibold text-slate-600">
                                                                    {member.profile_complete}/4
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-3.5 py-2.5 text-center font-mono font-bold text-slate-800">
                                                            {member.uploads_count}
                                                        </td>
                                                        <td className="px-3.5 py-2.5 text-center font-mono font-bold text-slate-800">
                                                            {member.articles_count}
                                                        </td>
                                                        <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-700">
                                                            {member.attendance_rate === null
                                                                ? 'Belum ada rapat'
                                                                : `${member.attendance_hadir}/${member.attendance_total} (${member.attendance_rate}%)`}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Card>
                    </>
                ) : (
                    /* ===================================================================== */
                    /* ANGGOTA SEKBID VIEW — PERSONAL CONTRIBUTION, ATTENDANCE & DUES        */
                    /* ===================================================================== */
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <Card className="p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">Foto Saya Disetor</span>
                                <ImageIcon className="h-4 w-4 text-emerald-600" />
                            </div>
                            <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                {personalStats.my_uploads_total} Foto
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                                {personalStats.my_uploads_approved} tayang • {personalStats.my_uploads_pending} pending
                            </p>
                        </Card>

                        <Card className="p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">Draf Berita Saya</span>
                                <Newspaper className="h-4 w-4 text-sky-600" />
                            </div>
                            <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                {personalStats.my_articles_total} Artikel
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                                {personalStats.my_articles_published} terbit • {personalStats.my_articles_pending} review
                            </p>
                        </Card>

                        <Card className="p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">Kehadiran Rapat Saya</span>
                                <CalendarCheck2 className="h-4 w-4 text-indigo-600" />
                            </div>
                            <p className="mt-2 tabular-nums text-2xl font-extrabold text-slate-900">
                                {personalStats.attendance.rate === null
                                    ? '—'
                                    : `${personalStats.attendance.rate}%`}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                                {personalStats.attendance.total > 0
                                    ? `${personalStats.attendance.hadir} hadir dari ${personalStats.attendance.total} rapat`
                                    : 'Belum ada presensi rapat tercatat'}
                            </p>
                        </Card>

                        <Card className="p-4">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-500">
                                    Kas {personalStats.current_due.month_label}
                                </span>
                                <Wallet className="h-4 w-4 text-amber-600" />
                            </div>
                            <p
                                className={`mt-2 text-xl font-extrabold ${
                                    personalStats.current_due.status === 'paid'
                                        ? 'text-emerald-700'
                                        : personalStats.current_due.status === 'exempt'
                                          ? 'text-slate-700'
                                          : 'text-rose-600'
                                }`}
                            >
                                {personalStats.current_due.status === 'paid'
                                    ? 'Lunas'
                                    : personalStats.current_due.status === 'exempt'
                                      ? 'Bebas Iuran'
                                      : 'Belum Lunas'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                                Dicatat oleh Bendahara OSIS
                            </p>
                        </Card>
                    </div>
                )}

                {/* Shared Bottom Workspace: Program Kerja & Dokumentasi/Berita */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Program Kerja Sekbid */}
                    <Card className="flex flex-col justify-between p-6">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                                    <Briefcase className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        {isKetuaBidang ? 'Kelola Program Kerja Bidang' : 'Target Program Kerja Bidang (Pantau)'}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        {isKetuaBidang
                                            ? 'Ajukan proker baru, perbarui progres %, dan baca disposisi Pembina.'
                                            : 'Daftar program kerja bidang yang disusun Ketua Sekbid sebagai panduan tugas Anda.'}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2.5">
                                {recentPrograms.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                                        Belum ada program kerja untuk Sekbid ini.
                                    </p>
                                ) : (
                                    recentPrograms.map((p) => (
                                        <div
                                            key={p.id}
                                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-3"
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="truncate text-xs font-bold text-slate-900">{p.name}</p>
                                                    <p className="text-[11px] text-slate-500">
                                                        Progres {p.progress_percent}%
                                                        {p.pic_name ? ` • PJ: ${p.pic_name}` : ''}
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
                                                    {p.is_public ? 'Tayang' : 'Pending ACC'}
                                                </span>
                                            </div>
                                            {p.pembina_note && (
                                                <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-800">
                                                    <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                                    <span>
                                                        <strong>Arahan Pembina:</strong> {p.pembina_note}
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <Link
                            href={`${portalBase}/program-kerja`}
                            className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white transition hover:bg-slate-800"
                        >
                            {isKetuaBidang ? 'Kelola & Ajukan Proker Sekbid' : 'Lihat Detail Program Kerja'}
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </Card>

                    {/* Dokumentasi & Draf Berita */}
                    <Card className="flex flex-col justify-between p-6">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                                    <ImageIcon className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        {isKetuaBidang ? 'Dokumentasi & Liputan Bidang' : 'Setoran Dokumentasi & Draf Saya'}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        {isKetuaBidang
                                            ? 'Seluruh foto & draf liputan yang masuk dari anggota bidang Anda.'
                                            : 'Foto dokumentasi dan draf berita yang Anda kirim sendiri (menunggu ACC Sekretaris).'}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5">
                                {recentGalleries.length === 0 ? (
                                    <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                                        {isKetuaBidang
                                            ? 'Belum ada foto dokumentasi di bidang ini.'
                                            : 'Anda belum mengunggah foto dokumentasi kegiatan.'}
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2.5">
                                        {recentGalleries.slice(0, 3).map((g) => (
                                            <div key={g.id} className="relative overflow-hidden rounded-xl border border-slate-200">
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

                            {recentArticles.length > 0 && (
                                <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                        {isKetuaBidang ? 'Draf Berita Terbaru Bidang' : 'Draf Berita Saya'}
                                    </p>
                                    {recentArticles.slice(0, 3).map((a) => (
                                        <div
                                            key={a.id}
                                            className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                                        >
                                            <span className="truncate font-semibold text-slate-800">{a.title}</span>
                                            <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                                                {a.status === 'published' ? 'Terbit' : 'Review'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-2.5">
                            <Link
                                href={`${portalBase}/dokumentasi`}
                                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white transition hover:bg-slate-800"
                            >
                                <Camera className="h-3.5 w-3.5" /> Unggah Foto
                            </Link>
                            <Link
                                href={`${portalBase}/berita`}
                                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                            >
                                <Newspaper className="h-3.5 w-3.5" /> Tulis Draf Berita
                            </Link>
                        </div>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
