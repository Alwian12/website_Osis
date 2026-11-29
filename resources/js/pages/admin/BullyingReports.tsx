import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Download,
    Eye,
    Lock,
    Search,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import {
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    Input,
    Label,
    Modal,
    Pagination,
    Select,
    Textarea,
} from '@/components/ui/primitives';
import { Paginated, SharedPageProps } from '@/types';
import { formatDate } from '@/lib/utils';

interface BullyingReportItem {
    id: number;
    ticket_code: string;
    reporter_role: 'korban' | 'saksi';
    reporter_name?: string | null;
    reporter_class?: string | null;
    reporter_contact?: string | null;
    category: string;
    reported_person?: string | null;
    incident_location?: string | null;
    incident_date?: string | null;
    chronology: string;
    evidence_path?: string | null;
    evidence_name?: string | null;
    urgency: 'low' | 'medium' | 'high' | 'urgent';
    status: 'new' | 'investigating' | 'counseling' | 'resolved' | 'archived';
    bk_response?: string | null;
    internal_notes?: string | null;
    handler?: { id: number; name: string; role: string } | null;
    created_at: string;
}

const URGENCY_STYLE: Record<string, string> = {
    urgent: 'border-rose-300 bg-rose-50 text-rose-700',
    high: 'border-orange-300 bg-orange-50 text-orange-700',
    medium: 'border-amber-200 bg-amber-50 text-amber-800',
    low: 'border-slate-200 bg-slate-100 text-slate-600',
};

const STATUS_STYLE: Record<string, string> = {
    new: 'border-rose-200 bg-rose-50 text-rose-700',
    investigating: 'border-amber-200 bg-amber-50 text-amber-800',
    counseling: 'border-blue-200 bg-blue-50 text-blue-700',
    resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    archived: 'border-slate-200 bg-slate-100 text-slate-500',
};

function getXsrfCookie(): string {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export default function AdminBullyingReports({
    reports,
    filters,
    categories,
    statuses,
    urgencies,
    counts,
}: {
    reports: Paginated<BullyingReportItem>;
    filters: { status?: string; urgency?: string; category?: string; search?: string };
    categories: string[];
    statuses: Record<string, string>;
    urgencies: Record<string, string>;
    counts: { new: number; urgent: number; investigating: number; counseling: number; resolved: number };
}) {
    const { props } = usePage<SharedPageProps>();
    const portal = '/' + (props.auth.admin?.portal_prefix || 'bk');
    const canDelete = Boolean(props.auth.admin?.is_super_admin);

    const [search, setSearch] = useState(filters.search || '');
    const [selected, setSelected] = useState<BullyingReportItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<BullyingReportItem | null>(null);

    const form = useForm({
        status: 'new',
        urgency: 'medium',
        bk_response: '',
        internal_notes: '',
    });

    const applyFilter = (patch: Record<string, string | undefined>) => {
        router.get(
            `${portal}/pengaduan-bullying`,
            { ...filters, search, ...patch },
            { preserveState: true, replace: true }
        );
    };

    const openDetail = (item: BullyingReportItem) => {
        setSelected(item);
        form.setData({
            status: item.status,
            urgency: item.urgency,
            bk_response: item.bk_response || '',
            internal_notes: item.internal_notes || '',
        });

        // Audit trail: log confidential view asynchronously
        fetch(`${portal}/pengaduan-bullying/${item.id}/log-view`, {
            method: 'POST',
            headers: {
                'X-XSRF-TOKEN': getXsrfCookie(),
                'X-Requested-With': 'XMLHttpRequest',
            },
            credentials: 'same-origin',
        }).catch(() => {});
    };

    const submitUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selected) return;
        form.put(`${portal}/pengaduan-bullying/${selected.id}`, {
            preserveScroll: true,
            onSuccess: () => setSelected(null),
        });
    };

    return (
        <AdminLayout title="Pengaduan Bullying (Rahasia BK)" breadcrumb="Pengaduan Bullying">
            <Head title="Pengaduan Bullying — Konsol Rahasia BK" />

            {/* Confidentiality Notice */}
            <div className="mb-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                <Lock className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                    <strong>Data Rahasia Perlindungan Siswa:</strong> Dilarang menyebarluaskan tangkapan layar, identitas
                    korban, atau isi kronologi di luar kewenangan Guru BK &amp; Pembina OSIS. Setiap pembukaan detail
                    dicatat otomatis di Activity Log.
                </span>
            </div>

            {/* Counters */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    { key: 'new', label: 'Laporan Baru', count: counts.new, color: 'text-rose-600', mode: 'status' },
                    { key: 'urgent', label: 'Darurat / Tinggi', count: counts.urgent, color: 'text-orange-600', mode: 'urgency' },
                    { key: 'investigating', label: 'Ditelaah BK', count: counts.investigating, color: 'text-amber-600', mode: 'status' },
                    { key: 'counseling', label: 'Konseling / Mediasi', count: counts.counseling, color: 'text-blue-700', mode: 'status' },
                    { key: 'resolved', label: 'Selesai', count: counts.resolved, color: 'text-emerald-600', mode: 'status' },
                ].map((c) => (
                    <button
                        key={c.key}
                        type="button"
                        onClick={() =>
                            c.mode === 'urgency'
                                ? applyFilter({ urgency: filters.urgency === 'urgent' ? '' : 'urgent', status: '' })
                                : applyFilter({ status: filters.status === c.key ? '' : c.key, urgency: '' })
                        }
                        className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300"
                    >
                        <p className={`font-display text-2xl font-bold tabular-nums ${c.color}`}>{c.count}</p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">{c.label}</p>
                    </button>
                ))}
            </div>

            {/* Filters */}
            <Card className="mb-6 p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({})}
                            placeholder="Cari kode tiket, nama, kronologi..."
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={filters.category || ''}
                        onChange={(e) => applyFilter({ category: e.target.value })}
                    >
                        <option value="">Semua Jenis Perundungan</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </Select>
                    <Select
                        value={filters.urgency || ''}
                        onChange={(e) => applyFilter({ urgency: e.target.value })}
                    >
                        <option value="">Semua Tingkat Urgensi</option>
                        {Object.entries(urgencies).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </Select>
                    <Select
                        value={filters.status || ''}
                        onChange={(e) => applyFilter({ status: e.target.value })}
                    >
                        <option value="">Semua Status Aktif</option>
                        {Object.entries(statuses).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                    </Select>
                </div>
            </Card>

            {/* List */}
            {reports.data.length === 0 ? (
                <EmptyState
                    title="Belum ada laporan perundungan"
                    description="Laporan yang dikirim siswa melalui /pengaduan-bullying akan tampil di sini secara tertutup."
                />
            ) : (
                <div className="space-y-3">
                    {reports.data.map((item) => (
                        <Card key={item.id} className="p-5 transition hover:border-slate-300">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="font-mono font-bold text-slate-900">{item.ticket_code}</span>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                                URGENCY_STYLE[item.urgency] || ''
                                            }`}
                                        >
                                            {item.urgency === 'urgent' && <AlertTriangle className="h-3 w-3" />}
                                            {urgencies[item.urgency] || item.urgency}
                                        </span>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                STATUS_STYLE[item.status] || ''
                                            }`}
                                        >
                                            {statuses[item.status] || item.status}
                                        </span>
                                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                                            {item.reporter_role === 'korban' ? 'Korban' : 'Saksi'}
                                        </span>
                                        <span className="text-slate-400">{formatDate(item.created_at)}</span>
                                    </div>
                                    <h3 className="font-display mt-2 text-base font-bold text-slate-900">
                                        {item.category}
                                    </h3>
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.chronology}</p>
                                    <p className="mt-2 text-xs text-slate-500">
                                        Pelapor:{' '}
                                        <strong className="text-slate-700">{item.reporter_name || 'Anonim'}</strong>
                                        {item.reporter_class ? ` (${item.reporter_class})` : ''}
                                        {item.incident_location ? ` • Lokasi: ${item.incident_location}` : ''}
                                        {item.evidence_path ? ' • [Ada Lampiran Bukti]' : ''}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <Button size="sm" onClick={() => openDetail(item)}>
                                        <Eye className="h-3.5 w-3.5" /> Detail &amp; Tangani
                                    </Button>
                                    {canDelete && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-rose-600 hover:bg-rose-50"
                                            onClick={() => setDeleteTarget(item)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={reports.links} />

            {/* Detail & Penanganan Modal */}
            <Modal
                open={!!selected}
                onClose={() => setSelected(null)}
                title={selected ? `Pengaduan Rahasia ${selected.ticket_code}` : 'Detail Pengaduan'}
                description={selected?.category}
                maxWidth="max-w-2xl"
            >
                {selected && (
                    <div className="space-y-5">
                        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                            <div>
                                <p className="font-semibold uppercase text-slate-400">Pelapor ({selected.reporter_role})</p>
                                <p className="mt-0.5 font-bold text-slate-900">
                                    {selected.reporter_name || 'Anonim'}
                                    {selected.reporter_class ? ` • ${selected.reporter_class}` : ''}
                                </p>
                                {selected.reporter_contact && (
                                    <p className="mt-0.5 text-slate-600">Kontak: {selected.reporter_contact}</p>
                                )}
                            </div>
                            <div>
                                <p className="font-semibold uppercase text-slate-400">Pihak Terlapor &amp; Kejadian</p>
                                <p className="mt-0.5 font-bold text-slate-900">
                                    {selected.reported_person || 'Tidak disebutkan'}
                                </p>
                                <p className="mt-0.5 text-slate-600">
                                    {selected.incident_location || 'Lokasi tidak disebut'}
                                    {selected.incident_date ? ` • ${formatDate(selected.incident_date)}` : ''}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                                <ShieldAlert className="h-3.5 w-3.5 text-rose-600" /> Kronologi Kejadian
                            </p>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                                {selected.chronology}
                            </p>
                            {selected.evidence_path && (
                                <div className="mt-4 border-t border-slate-100 pt-3">
                                    <a
                                        href={`${portal}/pengaduan-bullying/${selected.id}/bukti`}
                                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                                    >
                                        <Download className="h-3.5 w-3.5" />
                                        Unduh Lampiran Bukti Privat ({selected.evidence_name || 'Bukti'})
                                    </a>
                                </div>
                            )}
                        </div>

                        <form onSubmit={submitUpdate} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <Label>Status Penanganan</Label>
                                    <Select
                                        value={form.data.status}
                                        onChange={(e) => form.setData('status', e.target.value)}
                                    >
                                        {Object.entries(statuses).map(([k, v]) => (
                                            <option key={k} value={k}>
                                                {v}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                                <div>
                                    <Label>Tingkat Urgensi</Label>
                                    <Select
                                        value={form.data.urgency}
                                        onChange={(e) => form.setData('urgency', e.target.value)}
                                    >
                                        {Object.entries(urgencies).map(([k, v]) => (
                                            <option key={k} value={k}>
                                                {v}
                                            </option>
                                        ))}
                                    </Select>
                                </div>
                            </div>

                            <div>
                                <Label>Pesan Tindak Lanjut untuk Pelapor (Tampil saat Cek Tiket + PIN)</Label>
                                <Textarea
                                    rows={3}
                                    value={form.data.bk_response}
                                    onChange={(e) => form.setData('bk_response', e.target.value)}
                                    placeholder="Contoh: Laporan sudah kami terima dan jadwalkan pendampingan tertutup di Ruang BK besok pukul 09.00 WIB..."
                                />
                            </div>

                            <div>
                                <Label>Catatan Rahasia Internal BK / Pembina (Tidak Terlihat Pelapor)</Label>
                                <Textarea
                                    rows={3}
                                    value={form.data.internal_notes}
                                    onChange={(e) => form.setData('internal_notes', e.target.value)}
                                    placeholder="Catat hasil wawancara, pemanggilan orang tua, mediasi, atau koordinasi wali kelas..."
                                />
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                                <Button variant="outline" onClick={() => setSelected(null)}>
                                    Tutup
                                </Button>
                                <Button type="submit" disabled={form.processing}>
                                    <CheckCircle2 className="h-4 w-4" />
                                    {form.processing ? 'Menyimpan...' : 'Simpan Penanganan'}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (!deleteTarget) return;
                    router.delete(`${portal}/pengaduan-bullying/${deleteTarget.id}`, {
                        preserveScroll: true,
                        onSuccess: () => setDeleteTarget(null),
                    });
                }}
                title="Hapus Laporan Pengaduan?"
                description={`Laporan ${deleteTarget?.ticket_code} beserta file buktinya akan dihapus permanen. Gunakan status "Diarsipkan" jika masih diperlukan sebagai dokumen sekolah.`}
                confirmLabel="Hapus Permanen"
            />
        </AdminLayout>
    );
}

