import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, CheckCircle2, HeartHandshake, Lock, ShieldAlert } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Card } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

interface RecentBullying {
    id: number;
    ticket_code: string;
    reporter_role: string;
    reporter_name?: string | null;
    reporter_class?: string | null;
    category: string;
    urgency: string;
    status: string;
    created_at: string;
    handler?: { id: number; name: string } | null;
}

const URGENCY_BADGE: Record<string, string> = {
    urgent: 'border-rose-300 bg-rose-50 text-rose-700',
    high: 'border-orange-300 bg-orange-50 text-orange-700',
    medium: 'border-amber-200 bg-amber-50 text-amber-800',
    low: 'border-slate-200 bg-slate-100 text-slate-600',
};

const STATUS_LABEL: Record<string, string> = {
    new: 'Laporan Masuk',
    investigating: 'Ditelaah Guru BK',
    counseling: 'Konseling / Mediasi',
    resolved: 'Selesai',
    archived: 'Diarsipkan',
};

export default function BkDashboard({
    stats,
    recentReports = [],
}: {
    stats: {
        total_active: number;
        new: number;
        urgent: number;
        counseling: number;
        resolved: number;
    };
    recentReports: RecentBullying[];
}) {
    return (
        <AdminLayout title="Dashboard Guru BK" breadcrumb="Ruang Konseling & Anti-Bullying">
            <Head title="Dashboard Guru BK" />

            <div className="space-y-6">
                {/* Confidentiality Banner */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-[#161B22] p-6 text-white sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4C430]/15 text-[#F4C430]">
                            <Lock className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="font-mono text-[11px] uppercase tracking-wider text-[#F4C430]">
                                RUANG TERISOLASI • KERAHASIAAN TINGGI
                            </p>
                            <h2 className="font-display mt-0.5 text-lg font-bold text-white">
                                Portal Bimbingan Konseling &amp; Perlindungan Siswa
                            </h2>
                            <p className="mt-1 text-xs text-slate-300">
                                Seluruh laporan perundungan di ruang ini hanya dapat diakses oleh Guru BK &amp; Pembina
                                OSIS. Setiap akses dan pembaruan tercatat otomatis pada log audit keamanan.
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/bk/pengaduan-bullying"
                        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#F4C430] px-4 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#E5B520]"
                    >
                        Buka Semua Pengaduan <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                {/* KPI Stats */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <Card className="p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Laporan Baru Masuk</span>
                            <ShieldAlert className="h-4 w-4 text-rose-600" />
                        </div>
                        <p className="font-display mt-2 text-3xl font-bold tabular-nums text-slate-900">{stats.new}</p>
                        <p className="mt-1 text-[11px] text-slate-500">Perlu penelaahan awal segera</p>
                    </Card>

                    <Card className="p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Prioritas Darurat / Tinggi</span>
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                        </div>
                        <p className="font-display mt-2 text-3xl font-bold tabular-nums text-rose-600">
                            {stats.urgent}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">Laporan aktif berisiko tinggi</p>
                    </Card>

                    <Card className="p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Sedang Ditangani</span>
                            <HeartHandshake className="h-4 w-4 text-blue-600" />
                        </div>
                        <p className="font-display mt-2 text-3xl font-bold tabular-nums text-blue-700">
                            {stats.counseling}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">Penelaahan &amp; konseling aktif</p>
                    </Card>

                    <Card className="p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-500">Selesai Ditangani</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <p className="font-display mt-2 text-3xl font-bold tabular-nums text-emerald-600">
                            {stats.resolved}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">Kasus tuntas &amp; terdokumentasi</p>
                    </Card>
                </div>

                {/* Recent Bullying Reports */}
                <Card className="overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                        <h3 className="font-display text-base font-bold text-slate-900">
                            Antrean Pengaduan Terbaru (Diurutkan Prioritas)
                        </h3>
                        <Link
                            href="/bk/pengaduan-bullying"
                            className="text-xs font-semibold text-slate-700 hover:text-slate-950"
                        >
                            Kelola Semua →
                        </Link>
                    </div>
                    {recentReports.length === 0 ? (
                        <div className="p-10 text-center text-sm text-slate-500">
                            Belum ada pengaduan bullying aktif saat ini.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {recentReports.map((r) => (
                                <Link
                                    key={r.id}
                                    href="/bk/pengaduan-bullying"
                                    className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-mono font-bold text-slate-900">{r.ticket_code}</span>
                                            <span
                                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                    URGENCY_BADGE[r.urgency] || ''
                                                }`}
                                            >
                                                {r.urgency}
                                            </span>
                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                                {STATUS_LABEL[r.status] || r.status}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-sm font-semibold text-slate-800">{r.category}</p>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Pelapor ({r.reporter_role}): {r.reporter_name || 'Anonim'}
                                            {r.reporter_class ? ` • ${r.reporter_class}` : ''} • {formatDate(r.created_at)}
                                        </p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-700">
                                        Tindak Lanjuti <ArrowRight className="h-3.5 w-3.5" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </AdminLayout>
    );
}

