import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Search, ArrowRight, Trash2, Sparkles } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { canManageSecretariat } from '@/lib/permissions';
import { Button, Card, ConfirmDialog, EmptyState, Input, Pagination, Select } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { Paginated, RegistrationReportItem, SharedPageProps } from '@/types';
import { formatDateTime, REPORT_TYPE_LABELS } from '@/lib/utils';

export default function AdminReports({
    reports,
    counts,
    filters,
}: {
    reports: Paginated<RegistrationReportItem>;
    counts: { all: number; new: number; under_review: number; awaiting_info: number; resolved: number };
    filters: { search?: string; status?: string; report_type?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [deleting, setDeleting] = useState<RegistrationReportItem | null>(null);
    const [cleanupOpen, setCleanupOpen] = useState(false);

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/laporan-kesalahan', { search, status }, { preserveState: true, replace: true });
    };

    const pills = [
        { key: '', label: `Semua (${counts.all})` },
        { key: 'new', label: `Baru (${counts.new})` },
        { key: 'under_review', label: `Diperiksa (${counts.under_review})` },
        { key: 'awaiting_info', label: `Menunggu Info (${counts.awaiting_info})` },
        { key: 'resolved', label: `Selesai (${counts.resolved})` },
    ];

    return (
        <AdminLayout
            title="Laporan Kesalahan Siswa"
            breadcrumb="Laporan Kesalahan"
            actions={
                canManage && counts.resolved > 0 ? (
                    <Button variant="outline" size="sm" onClick={() => setCleanupOpen(true)}>
                        <Sparkles className="h-3.5 w-3.5" /> Bersihkan Selesai/Ditolak
                    </Button>
                ) : undefined
            }
        >
            <Head title="Laporan Kesalahan Siswa" />

            <div className="mb-4 flex flex-wrap gap-2">
                {pills.map((p) => (
                    <button
                        key={p.key}
                        type="button"
                        onClick={() => {
                            setStatus(p.key);
                            router.get('/admin/laporan-kesalahan', { search, status: p.key }, { preserveState: true, replace: true });
                        }}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            status === p.key
                                ? 'bg-sage-600 text-white'
                                : 'border border-[#C9D3DE] bg-white text-[#34465B] hover:bg-[#E7ECF1]'
                        }`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nomor laporan, nama pelapor, kelas, atau nama peserta..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-48">
                        <option value="">Semua Status</option>
                        <option value="new">Baru</option>
                        <option value="under_review">Sedang Diperiksa</option>
                        <option value="awaiting_info">Menunggu Info</option>
                        <option value="resolved">Selesai</option>
                        <option value="rejected">Ditolak</option>
                    </Select>
                    <Button type="submit" variant="outline">
                        Filter
                    </Button>
                </form>
            </Card>

            {reports.data.length === 0 ? (
                <EmptyState
                    title="Tidak ada laporan kesalahan"
                    description="Laporan dari siswa terkait kesalahan nama, kelas, atau cabang lomba akan muncul di sini."
                />
            ) : (
                <div className="space-y-3">
                    {reports.data.map((r) => (
                        <Card key={r.id} className="p-5 transition hover:border-sage-300">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-xs font-bold text-sage-700">
                                            {r.report_number}
                                        </span>
                                        <StatusBadge status={r.status} />
                                        <span className="rounded-full bg-[#E7ECF1] px-2.5 py-0.5 text-[11px] font-medium text-[#34465B]">
                                            {REPORT_TYPE_LABELS[r.report_type] || r.report_type}
                                        </span>
                                    </div>
                                    <p className="text-sm font-semibold text-[#26354B]">
                                        Dilaporkan: {r.participant_reference || '-'}
                                        {r.competition ? ` • ${r.competition.name}` : ''}
                                    </p>
                                    <p className="line-clamp-2 text-xs text-[#34465B]">{r.description}</p>
                                    <p className="text-[11px] text-[#718096]">
                                        Pelapor: {r.reporter_name} ({r.reporter_class}) • {formatDateTime(r.created_at)}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <Link
                                        href={`/admin/laporan-kesalahan/${r.id}`}
                                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage-600 px-3.5 text-xs font-semibold text-white transition hover:bg-sage-700"
                                    >
                                        {canManage ? 'Tangani' : 'Detail'} <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                    {canManage && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-9 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                            onClick={() => setDeleting(r)}
                                            title="Hapus Laporan"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={reports.links} />

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/laporan-kesalahan/${deleting.id}`, {
                        onFinish: () => setDeleting(null),
                    });
                }}
                title="Hapus Laporan Kesalahan?"
                description={`Laporan ${deleting?.report_number} dari ${deleting?.reporter_name} akan dihapus permanen.`}
                confirmLabel="Ya, Hapus"
            />

            <ConfirmDialog
                open={cleanupOpen}
                onClose={() => setCleanupOpen(false)}
                onConfirm={() => {
                    router.delete('/admin/laporan-kesalahan-bersihkan', {
                        onFinish: () => setCleanupOpen(false),
                    });
                }}
                title="Bersihkan Laporan Selesai & Ditolak?"
                description="Semua laporan yang sudah berstatus Selesai atau Ditolak akan dihapus permanen agar daftar laporan tetap bersih. Laporan baru/sedang diperiksa tetap aman."
                confirmLabel="Ya, Bersihkan"
            />
        </AdminLayout>
    );
}
