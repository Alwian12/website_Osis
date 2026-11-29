import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Archive, CheckCircle2, Eye, MessageSquareText, Search, Trash2 } from 'lucide-react';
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
import { canManageSecretariat } from '@/lib/permissions';

interface AspirationItem {
    id: number;
    reference_code: string;
    sender_name?: string | null;
    sender_class?: string | null;
    category: string;
    subject: string;
    message: string;
    status: 'new' | 'under_review' | 'in_progress' | 'resolved';
    internal_notes?: string | null;
    is_archived: boolean;
    handler?: { id: number; name: string } | null;
    created_at: string;
}

const STATUS_BADGE: Record<string, string> = {
    new: 'border-amber-200 bg-amber-50 text-amber-800',
    under_review: 'border-sky-200 bg-sky-50 text-sky-700',
    in_progress: 'border-blue-200 bg-blue-50 text-blue-700',
    resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

export default function AdminAspirations({
    aspirations,
    filters,
    categories,
    statuses,
    counts,
}: {
    aspirations: Paginated<AspirationItem>;
    filters: { status?: string; category?: string; archived?: string; search?: string };
    categories: string[];
    statuses: Record<string, string>;
    counts: { new: number; under_review: number; in_progress: number; resolved: number; archived: number };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth.admin);

    const [search, setSearch] = useState(filters.search || '');
    const [selected, setSelected] = useState<AspirationItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<AspirationItem | null>(null);

    const form = useForm({
        status: 'new',
        internal_notes: '',
    });

    const applyFilter = (patch: Record<string, string | undefined>) => {
        router.get(
            '/admin/aspirasi',
            { ...filters, search, ...patch },
            { preserveState: true, replace: true }
        );
    };

    const openDetail = (item: AspirationItem) => {
        setSelected(item);
        form.setData({
            status: item.status,
            internal_notes: item.internal_notes || '',
        });
    };

    const submitUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selected) return;
        form.put(`/admin/aspirasi/${selected.id}`, {
            preserveScroll: true,
            onSuccess: () => setSelected(null),
        });
    };

    return (
        <AdminLayout title="Aspirasi Siswa" breadcrumb="Aspirasi">
            <Head title="Kelola Aspirasi Siswa" />

            {/* Status Counters */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    { key: 'new', label: 'Baru Masuk', count: counts.new, color: 'text-amber-600' },
                    { key: 'under_review', label: 'Ditinjau', count: counts.under_review, color: 'text-sky-600' },
                    { key: 'in_progress', label: 'Tindak Lanjut', count: counts.in_progress, color: 'text-blue-700' },
                    { key: 'resolved', label: 'Selesai', count: counts.resolved, color: 'text-emerald-600' },
                    { key: 'archived', label: 'Diarsipkan', count: counts.archived, color: 'text-slate-500' },
                ].map((c) => (
                    <button
                        key={c.key}
                        type="button"
                        onClick={() =>
                            c.key === 'archived'
                                ? applyFilter({ archived: 'only', status: '' })
                                : applyFilter({ archived: '', status: filters.status === c.key ? '' : c.key })
                        }
                        className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                    >
                        <p className={`font-display text-2xl font-bold tabular-nums ${c.color}`}>{c.count}</p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">{c.label}</p>
                    </button>
                ))}
            </div>

            {/* Filters */}
            <Card className="mb-6 p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <div className="relative md:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && applyFilter({})}
                            placeholder="Cari kode referensi, subjek, isi, atau nama pengirim..."
                            className="pl-9"
                        />
                    </div>
                    <Select
                        value={filters.category || ''}
                        onChange={(e) => applyFilter({ category: e.target.value })}
                    >
                        <option value="">Semua Kategori</option>
                        {categories.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </Select>
                    <Select
                        value={filters.archived === 'only' ? 'archived' : filters.status || ''}
                        onChange={(e) =>
                            e.target.value === 'archived'
                                ? applyFilter({ archived: 'only', status: '' })
                                : applyFilter({ archived: '', status: e.target.value })
                        }
                    >
                        <option value="">Semua Status Aktif</option>
                        {Object.entries(statuses).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                        <option value="archived">Hanya Arsip</option>
                    </Select>
                </div>
            </Card>

            {/* List */}
            {aspirations.data.length === 0 ? (
                <EmptyState
                    title="Belum ada aspirasi ditemukan"
                    description="Aspirasi yang dikirim siswa melalui halaman /aspirasi akan tampil di sini."
                />
            ) : (
                <div className="space-y-3">
                    {aspirations.data.map((item) => (
                        <Card key={item.id} className="p-5 transition hover:border-slate-300">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="font-mono font-bold text-slate-900">{item.reference_code}</span>
                                        <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                                            {item.category}
                                        </span>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                STATUS_BADGE[item.status] || ''
                                            }`}
                                        >
                                            {statuses[item.status] || item.status}
                                        </span>
                                        <span className="text-slate-400">{formatDate(item.created_at)}</span>
                                    </div>
                                    <h3 className="font-display mt-2 text-base font-bold text-slate-900">
                                        {item.subject}
                                    </h3>
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.message}</p>
                                    <p className="mt-2 text-xs text-slate-500">
                                        Pengirim: <strong className="text-slate-700">{item.sender_name || 'Tanpa Nama'}</strong>
                                        {item.sender_class ? ` (${item.sender_class})` : ''}
                                        {item.handler ? ` • Ditangani: ${item.handler.name}` : ''}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <Button size="sm" variant="secondary" onClick={() => openDetail(item)}>
                                        <Eye className="h-3.5 w-3.5" /> Detail
                                    </Button>
                                    {canManage && (
                                        <>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    router.patch(
                                                        `/admin/aspirasi/${item.id}/arsip`,
                                                        {},
                                                        { preserveScroll: true }
                                                    )
                                                }
                                                title={item.is_archived ? 'Pulihkan dari arsip' : 'Arsipkan'}
                                            >
                                                <Archive className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-rose-600 hover:bg-rose-50"
                                                onClick={() => setDeleteTarget(item)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={aspirations.links} />

            {/* Detail & Tindak Lanjut Modal */}
            <Modal
                open={!!selected}
                onClose={() => setSelected(null)}
                title={selected ? `Aspirasi ${selected.reference_code}` : 'Detail Aspirasi'}
                description={selected?.subject}
            >
                {selected && (
                    <div className="space-y-5">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                                <span>Kategori: <strong className="text-slate-800">{selected.category}</strong></span>
                                <span>•</span>
                                <span>
                                    Pengirim: <strong className="text-slate-800">{selected.sender_name || 'Tanpa Nama'}</strong>
                                    {selected.sender_class ? ` (${selected.sender_class})` : ''}
                                </span>
                            </div>
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                                {selected.message}
                            </p>
                        </div>

                        {canManage ? (
                            <form onSubmit={submitUpdate} className="space-y-4">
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
                                    <Label>Catatan Internal Pengurus</Label>
                                    <Textarea
                                        rows={3}
                                        value={form.data.internal_notes}
                                        onChange={(e) => form.setData('internal_notes', e.target.value)}
                                        placeholder="Catat hasil pembahasan rapat, tindak lanjut, atau arahan Pembina..."
                                    />
                                </div>
                                <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                                    <Button variant="outline" onClick={() => setSelected(null)}>
                                        Tutup
                                    </Button>
                                    <Button type="submit" disabled={form.processing}>
                                        <CheckCircle2 className="h-4 w-4" />
                                        {form.processing ? 'Menyimpan...' : 'Simpan Pembaruan'}
                                    </Button>
                                </div>
                            </form>
                        ) : (
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                                <p className="flex items-center gap-1.5 font-semibold uppercase text-slate-500">
                                    <MessageSquareText className="h-3.5 w-3.5" /> Catatan Internal
                                </p>
                                <p className="mt-1.5 text-sm text-slate-800">
                                    {selected.internal_notes || 'Belum ada catatan internal.'}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (!deleteTarget) return;
                    router.delete(`/admin/aspirasi/${deleteTarget.id}`, {
                        preserveScroll: true,
                        onSuccess: () => setDeleteTarget(null),
                    });
                }}
                title="Hapus Aspirasi?"
                description={`Aspirasi ${deleteTarget?.reference_code} akan dihapus permanen. Gunakan arsip jika masih diperlukan sebagai dokumentasi.`}
                confirmLabel="Hapus Permanen"
            />
        </AdminLayout>
    );
}
