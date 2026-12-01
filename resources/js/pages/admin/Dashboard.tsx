import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    CalendarRange,
    Trophy,
    Users,
    CheckCircle2,
    Clock,
    AlertTriangle,
    ArrowUpRight,
    FileEdit,
    ShieldCheck,
    ShieldAlert,
    ClipboardList,
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    BarChart,
    Bar,
    CartesianGrid,
} from 'recharts';
import AdminLayout from '@/layouts/AdminLayout';
import { Card } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { ActivityLogItem, ParticipantItem, RegistrationReportItem, SharedPageProps } from '@/types';
import { formatDateTime } from '@/lib/utils';

interface DashboardProps {
    stats: {
        total_events: number;
        active_events: number;
        total_competitions: number;
        total_participants: number;
        accepted_participants: number;
        pending_participants: number;
        revision_participants: number;
        open_reports: number;
        active_registrations_count: number;
    };
    activeRegistrationCompetitions: Array<{
        id: number;
        name: string;
        event_name: string;
        participants_count: number;
        quota: number;
        end_at: string | null;
    }>;
    registrationTrend: Array<{ date: string; peserta: number }>;
    competitionChart: Array<{ name: string; peserta: number; kuota: number }>;
    recentActivities: ActivityLogItem[];
    pendingReports: RegistrationReportItem[];
    verificationQueue: ParticipantItem[];
    roleMode: string;
}

export default function Dashboard({
    stats,
    activeRegistrationCompetitions,
    registrationTrend,
    competitionChart,
    recentActivities,
    pendingReports,
    verificationQueue,
    roleMode,
}: DashboardProps) {
    const { props } = usePage<SharedPageProps>();
    const admin = props.auth?.admin;
    const portalBase = `/${admin?.portal_prefix || 'admin'}`;
    const newBullyingCount = props.badges?.new_bullying ?? 0;

    const isPembina = roleMode === 'pembina';
    const isSuperAdmin = roleMode === 'super_admin';
    const isSekretarisTeam = roleMode === 'sekretaris' || roleMode === 'wakil_sekretaris';
    const isBendaharaTeam = roleMode === 'bendahara' || roleMode === 'wakil_bendahara';
    const isReadOnlyRole = !isSekretarisTeam && !isSuperAdmin;

    const dashboardMeta = isPembina
        ? {
              pageTitle: 'Dashboard Pengawasan Pembina OSIS',
              bannerTitle: 'Mode Pengawasan Pembina OSIS',
              bannerDesc:
                  'Pantau laporan perundungan (bullying) rahasia, progres kegiatan OSIS, serta riwayat aktivitas pengurus secara real-time.',
          }
        : isSuperAdmin
          ? {
                pageTitle: 'Dashboard Super Admin OSIS',
                bannerTitle: 'Mode Kontrol Penuh Super Admin',
                bannerDesc:
                    'Kelola seluruh modul organisasi, akun & hak akses pengurus, publikasi, serta pemantauan sistem pengaduan siswa.',
            }
          : isSekretarisTeam
            ? {
                  pageTitle: 'Dashboard Operasional Kesekretariatan',
                  bannerTitle: 'Mode Operasional Kesekretariatan OSIS',
                  bannerDesc:
                      'Kelola pendaftaran peserta, verifikasi program kerja & dokumentasi sekbid, pengumuman, surat, dan aspirasi siswa.',
              }
            : isBendaharaTeam
              ? {
                    pageTitle: 'Dashboard Keuangan & Bendahara OSIS',
                    bannerTitle: 'Mode Operasional Bendahara OSIS',
                    bannerDesc:
                        'Kelola Buku Kas OSIS, iuran kas bulanan pengurus, bukti nota, dan laporan keuangan transparan untuk Pembina & Ketua OSIS.',
                }
              : {
                    pageTitle: 'Dashboard Pengawasan Ketua OSIS',
                    bannerTitle: 'Mode Pengawasan Ketua & Wakil Ketua OSIS',
                    bannerDesc:
                        'Pantau statistik perlombaan, riwayat aktivitas pengurus, dan penyelesaian laporan siswa secara real-time.',
                };
    const kpiCards = [
        {
            label: 'Total Kegiatan',
            value: stats.total_events,
            sub: `${stats.active_events} aktif`,
            icon: CalendarRange,
            tone: 'bg-sage-50 text-sage-700',
        },
        {
            label: 'Cabang Lomba',
            value: stats.total_competitions,
            sub: `${stats.active_registrations_count} buka daftar`,
            icon: Trophy,
            tone: 'bg-emerald-50 text-emerald-700',
        },
        {
            label: 'Total Peserta',
            value: stats.total_participants,
            sub: `${stats.accepted_participants} diterima`,
            icon: Users,
            tone: 'bg-sky-50 text-sky-700',
        },
        {
            label: 'Menunggu Verifikasi',
            value: stats.pending_participants,
            sub: `${stats.revision_participants} perlu revisi`,
            icon: Clock,
            tone: 'bg-amber-50 text-amber-700',
        },
        {
            label: 'Laporan Siswa Aktif',
            value: stats.open_reports,
            sub: 'Perlu tindak lanjut',
            icon: AlertTriangle,
            tone: 'bg-rose-50 text-rose-700',
        },
    ];

    return (
        <AdminLayout
            title={dashboardMeta.pageTitle}
            breadcrumb="Dashboard"
            actions={
                isPembina ? (
                    <Link
                        href={`${portalBase}/pengaduan-bullying`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                    >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Laporan Perundungan{newBullyingCount > 0 ? ` (${newBullyingCount})` : ''}
                    </Link>
                ) : isBendaharaTeam ? (
                    <Link
                        href={`${portalBase}/keuangan`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                        Kelola Keuangan &amp; Kas <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                ) : (
                    <Link
                        href={`${portalBase}/peserta`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage-600 px-3.5 text-xs font-semibold text-white transition hover:bg-sage-700"
                    >
                        {isReadOnlyRole ? 'Lihat Peserta' : 'Kelola Peserta'} <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                )
            }
        >
            <Head title={dashboardMeta.pageTitle} />

            {/* Role Spotlight Banner */}
            <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-sage-200/80 bg-gradient-to-r from-sage-50 via-white to-white p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-600 text-white">
                        {isReadOnlyRole ? (
                            <ShieldCheck className="h-5 w-5" />
                        ) : (
                            <ClipboardList className="h-5 w-5" />
                        )}
                    </div>
                    <div>
                        <p className="text-sm font-bold text-[#26354B]">
                            {dashboardMeta.bannerTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-[#34465B]">
                            {dashboardMeta.bannerDesc}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {(isPembina || isSuperAdmin) && (
                        <Link
                            href={`${portalBase}/pengaduan-bullying`}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                                newBullyingCount > 0
                                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                                    : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            }`}
                        >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Laporan Perundungan ({newBullyingCount})
                        </Link>
                    )}
                    <Link
                        href={`${portalBase}/laporan-kesalahan`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9D3DE] bg-white px-3 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                    >
                        Laporan Siswa ({stats.open_reports})
                    </Link>
                    <Link
                        href={isReadOnlyRole ? `${portalBase}/activity-log` : `${portalBase}/pengumuman`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#26354B] px-3 text-xs font-semibold text-white hover:bg-sage-700"
                    >
                        {isReadOnlyRole ? 'Lihat Activity Log' : 'Buat Pengumuman'}
                    </Link>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div key={card.label}>
                            <Card className="p-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-medium text-[#718096]">{card.label}</span>
                                    <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${card.tone}`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                </div>
                                <p className="tabular-nums mt-3 text-2xl font-extrabold tracking-tight text-[#26354B]">
                                    {card.value}
                                </p>
                                <p className="mt-1 text-xs text-[#718096]">{card.sub}</p>
                            </Card>
                        </div>
                    );
                })}
            </div>

            {/* Charts */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="p-5 lg:col-span-7">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-[#26354B]">Perkembangan Pendaftaran (7 Hari)</h2>
                            <p className="text-xs text-[#718096]">Jumlah peserta yang tercatat per hari</p>
                        </div>
                        <Link href={`${portalBase}/statistik`} className="text-xs font-semibold text-sage-700 hover:underline">
                            Detail Statistik
                        </Link>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={registrationTrend}>
                                <defs>
                                    <linearGradient id="sageFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#607D9B" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#607D9B" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3EA" />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#718096' }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#718096' }} />
                                <Tooltip />
                                <Area
                                    type="monotone"
                                    dataKey="peserta"
                                    stroke="#607D9B"
                                    strokeWidth={2.5}
                                    fill="url(#sageFill)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="p-5 lg:col-span-5">
                    <div className="mb-4">
                        <h2 className="text-sm font-bold text-[#26354B]">Peserta per Cabang Lomba</h2>
                        <p className="text-xs text-[#718096]">Perbandingan jumlah pendaftar saat ini</p>
                    </div>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={competitionChart} layout="vertical" margin={{ left: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3EA" horizontal={false} />
                                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#718096' }} />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    width={110}
                                    tick={{ fontSize: 11, fill: '#34465B' }}
                                />
                                <Tooltip />
                                <Bar dataKey="peserta" fill="#607D9B" radius={[0, 6, 6, 0]} barSize={16} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>

            {/* Role-Tailored Bottom Panels */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Verification Queue (Sekretaris focus) or Active Registrations */}
                <Card className="p-5 lg:col-span-6">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-[#26354B]">
                                {isSekretarisTeam ? 'Antrean Verifikasi Peserta' : 'Pendaftaran Lomba Aktif'}
                            </h2>
                            <p className="text-xs text-[#718096]">
                                {isSekretarisTeam
                                    ? 'Peserta menunggu pemeriksaan atau revisi'
                                    : 'Cabang lomba yang sedang membuka pendaftaran'}
                            </p>
                        </div>
                        <Link
                            href={isSekretarisTeam ? `${portalBase}/peserta` : `${portalBase}/periode`}
                            className="text-xs font-semibold text-sage-700 hover:underline"
                        >
                            Lihat semua
                        </Link>
                    </div>

                    {isSekretarisTeam ? (
                        <div className="divide-y divide-[#DCE3EA]">
                            {verificationQueue.length === 0 ? (
                                <p className="py-8 text-center text-xs text-[#718096]">
                                    Semua peserta telah diverifikasi.
                                </p>
                            ) : (
                                verificationQueue.map((p) => (
                                    <div key={p.id} className="flex items-center justify-between py-3">
                                        <div>
                                            <p className="text-sm font-semibold text-[#26354B]">
                                                {p.full_name}{' '}
                                                <span className="font-normal text-[#718096]">({p.class})</span>
                                            </p>
                                            <p className="text-xs text-[#718096]">{p.competition?.name}</p>
                                        </div>
                                        <StatusBadge status={p.verification_status} />
                                    </div>
                                ))
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-[#DCE3EA]">
                            {activeRegistrationCompetitions.length === 0 ? (
                                <p className="py-8 text-center text-xs text-[#718096]">
                                    Belum ada pendaftaran aktif saat ini.
                                </p>
                            ) : (
                                activeRegistrationCompetitions.map((c) => (
                                    <div key={c.id} className="flex items-center justify-between py-3">
                                        <div>
                                            <p className="text-sm font-semibold text-[#26354B]">{c.name}</p>
                                            <p className="text-xs text-[#718096]">
                                                Tutup: {formatDateTime(c.end_at)}
                                            </p>
                                        </div>
                                        <span className="tabular-nums rounded-full bg-sage-50 px-2.5 py-1 text-xs font-semibold text-sage-800">
                                            {c.participants_count} / {c.quota}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </Card>

                {/* Right: Recent Activity Logs + Pending Student Reports */}
                <Card className="p-5 lg:col-span-6">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-bold text-[#26354B]">Aktivitas Terbaru</h2>
                            <p className="text-xs text-[#718096]">Riwayat perubahan data oleh pengurus OSIS</p>
                        </div>
                        <Link href={`${portalBase}/activity-log`} className="text-xs font-semibold text-sage-700 hover:underline">
                            Semua log
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {recentActivities.length === 0 ? (
                            <p className="py-8 text-center text-xs text-[#718096]">Belum ada aktivitas tercatat.</p>
                        ) : (
                            recentActivities.slice(0, 6).map((log) => (
                                <div key={log.id} className="flex items-start gap-3 rounded-xl bg-[#F7F8FA] p-3">
                                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sage-100 text-sage-700">
                                        <FileEdit className="h-3.5 w-3.5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-medium text-[#26354B]">{log.description}</p>
                                        <p className="mt-0.5 text-[11px] text-[#718096]">
                                            {log.admin?.name || 'Sistem'} • {formatDateTime(log.created_at)}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>

            {/* Pending Reports Strip */}
            {pendingReports.length > 0 && (
                <Card className="mt-6 p-5">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-amber-600" />
                            <h2 className="text-sm font-bold text-[#26354B]">Laporan Kesalahan Siswa Terbaru</h2>
                        </div>
                        <Link href={`${portalBase}/laporan-kesalahan`} className="text-xs font-semibold text-sage-700 hover:underline">
                            Tangani semua
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {pendingReports.map((r) => (
                            <Link
                                key={r.id}
                                href={`${portalBase}/laporan-kesalahan/${r.id}`}
                                className="rounded-xl border border-[#DCE3EA] bg-[#F7F8FA] p-3.5 transition hover:border-sage-300"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[11px] font-semibold text-sage-700">
                                        {r.report_number}
                                    </span>
                                    <StatusBadge status={r.status} />
                                </div>
                                <p className="mt-2 line-clamp-2 text-xs text-[#34465B]">{r.description}</p>
                                <p className="mt-2 text-[11px] text-[#718096]">
                                    Pelapor: {r.reporter_name} ({r.reporter_class})
                                </p>
                            </Link>
                        ))}
                    </div>
                </Card>
            )}
        </AdminLayout>
    );
}

