import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Calendar, CheckCircle2, MessageSquareQuote } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import {
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    FieldError,
    Input,
    Label,
    Modal,
    Pagination,
    Select,
    Textarea,
} from '@/components/ui/primitives';
import { Paginated, SharedPageProps } from '@/types';
import { canManageSecretariat, hasPermission } from '@/lib/permissions';
import { formatDate } from '@/lib/utils';

interface WorkProgramItem {
    id: number;
    period_id: number;
    division_id?: number | null;
    name: string;
    description?: string | null;
    objectives?: string | null;
    pic_name?: string | null;
    target_date?: string | null;
    progress_percent: number;
    status: 'planned' | 'in_progress' | 'completed' | 'postponed' | 'archived';
    is_featured: boolean;
    is_public: boolean;
    pembina_status?: 'approved' | 'revision' | 'noted' | null;
    pembina_note?: string | null;
    pembina_reviewed_at?: string | null;
    pembina_reviewer?: { id: number; name: string } | null;
    division?: { id: number; name: string } | null;
    period?: { id: number; name: string } | null;
}

const PEMBINA_STATUS_LABELS: Record<string, { label: string; style: string }> = {
    approved: { label: 'Disetujui Pembina', style: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
    revision: { label: 'Arahan Revisi Pembina', style: 'border-amber-200 bg-amber-50 text-amber-800' },
    noted: { label: 'Catatan Pembina', style: 'border-sky-200 bg-sky-50 text-sky-800' },
};

const STATUS_LABELS: Record<string, string> = {
    planned: 'Direncanakan',
    in_progress: 'Berjalan',
    completed: 'Terlaksana',
    postponed: 'Ditunda',
    archived: 'Diarsipkan',
};

export default function AdminWorkPrograms({
    programs,
    periods,
    divisions,
}: {
    programs: Paginated<WorkProgramItem>;
    periods: Array<{ id: number; name: string; is_current: boolean }>;
    divisions: Array<{ id: number; name: string }>;
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = hasPermission(props.auth?.admin, 'programs.manage');
    const canApprove = canManageSecretariat(props.auth?.admin);
    const canPembinaReview = hasPermission(props.auth?.admin, 'pembina.review');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<WorkProgramItem | null>(null);
    const [deleting, setDeleting] = useState<WorkProgramItem | null>(null);
    const [reviewing, setReviewing] = useState<WorkProgramItem | null>(null);

    const reviewForm = useForm({
        pembina_status: 'approved' as 'approved' | 'revision' | 'noted',
        pembina_note: '',
    });

    const openReview = (p: WorkProgramItem) => {
        setReviewing(p);
        reviewForm.setData({
            pembina_status: p.pembina_status || 'approved',
            pembina_note: p.pembina_note || '',
        });
    };

    const submitReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reviewing) return;
        reviewForm.patch(`${portalBase}/program-kerja/${reviewing.id}/disposisi`, {
            onSuccess: () => setReviewing(null),
        });
    };

    const form = useForm({
        period_id: (periods.find((p) => p.is_current)?.id || periods[0]?.id || '') as number | string,
        division_id: (divisions[0]?.id || '') as number | string,
        name: '',
        description: '',
        objectives: '',
        pic_name: '',
        target_date: '',
        progress_percent: 0,
        status: 'planned' as WorkProgramItem['status'],
        is_featured: false,
        is_public: true,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setModalOpen(true);
    };

    const openEdit = (p: WorkProgramItem) => {
        setEditing(p);
        form.setData({
            period_id: p.period_id,
            division_id: p.division_id || '',
            name: p.name,
            description: p.description || '',
            objectives: p.objectives || '',
            pic_name: p.pic_name || '',
            target_date: p.target_date?.slice(0, 10) || '',
            progress_percent: p.progress_percent,
            status: p.status,
            is_featured: p.is_featured,
            is_public: p.is_public,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/program-kerja/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/admin/program-kerja', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AdminLayout
            title="Manajemen Program Kerja OSIS"
            breadcrumb="Program Kerja"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tambah Program Kerja
                    </Button>
                ) : undefined
            }
        >
            <Head title="Program Kerja OSIS" />

            {programs.data.length === 0 ? (
                <EmptyState title="Belum ada program kerja" description="Tambahkan program kerja OSIS berdasarkan bidang." />
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {programs.data.map((p) => (
                        <Card key={p.id} className="flex flex-col justify-between p-5">
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-semibold text-sage-800">
                                        {p.division?.name || 'Umum'}
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                p.is_public
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {p.is_public ? 'Tayang Publik' : 'Menunggu ACC Sekretaris'}
                                        </span>
                                        <span className="rounded-full bg-[#DCE3EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#34465B]">
                                            {STATUS_LABELS[p.status] || p.status}
                                        </span>
                                    </div>
                                </div>
                                <h3 className="mt-2.5 text-base font-bold text-[#26354B]">{p.name}</h3>
                                {p.description && (
                                    <p className="mt-1 line-clamp-2 text-xs text-[#718096]">{p.description}</p>
                                )}

                                <div className="mt-4">
                                    <div className="mb-1 flex items-center justify-between text-xs">
                                        <span className="font-medium text-[#34465B]">Progres Pelaksanaan</span>
                                        <span className="tabular-nums font-bold text-sage-700">{p.progress_percent}%</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCE3EA]">
                                        <div
                                            className="h-full rounded-full bg-sage-600 transition-all"
                                            style={{ width: `${p.progress_percent}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#718096]">
                                    <span>PJ: <strong className="text-[#26354B]">{p.pic_name || '-'}</strong></span>
                                    {p.target_date && (
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                            {formatDate(p.target_date)}
                                        </span>
                                    )}
                                </div>

                                {p.pembina_status && (
                                    <div
                                        className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                                            PEMBINA_STATUS_LABELS[p.pembina_status]?.style || 'border-slate-200 bg-slate-50 text-slate-700'
                                        }`}
                                    >
                                        <p className="font-bold">
                                            {PEMBINA_STATUS_LABELS[p.pembina_status]?.label || 'Disposisi Pembina'}
                                            {p.pembina_reviewer?.name ? ` • ${p.pembina_reviewer.name}` : ''}
                                        </p>
                                        {p.pembina_note && <p className="mt-0.5 whitespace-pre-line">{p.pembina_note}</p>}
                                    </div>
                                )}
                            </div>

                            {(canManage || (canApprove && !p.is_public) || canPembinaReview) && (
                                <div className="mt-4 flex flex-wrap justify-end gap-1.5 border-t border-[#DCE3EA] pt-3">
                                    {canPembinaReview && (
                                        <Button size="sm" variant="outline" onClick={() => openReview(p)}>
                                            <MessageSquareQuote className="h-3.5 w-3.5" /> Disposisi Pembina
                                        </Button>
                                    )}
                                    {canApprove && !p.is_public && (
                                        <Button
                                            size="sm"
                                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                                            onClick={() =>
                                                router.patch(`${portalBase}/program-kerja/${p.id}/approve`, {}, { preserveScroll: true })
                                            }
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" /> ACC &amp; Tayangkan
                                        </Button>
                                    )}
                                    {canManage && (
                                        <>
                                            <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                                                <Pencil className="h-3.5 w-3.5" /> Edit / Progres
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-rose-600 hover:bg-rose-50"
                                                onClick={() => setDeleting(p)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={programs.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Program Kerja' : 'Tambah Program Kerja Baru'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Nama Program Kerja</Label>
                        <Input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
                        <FieldError message={form.errors.name} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Periode</Label>
                            <Select value={form.data.period_id} onChange={(e) => form.setData('period_id', e.target.value)}>
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Bidang Penanggung Jawab</Label>
                            <Select value={form.data.division_id} onChange={(e) => form.setData('division_id', e.target.value)}>
                                <option value="">Umum / Lintas Bidang</option>
                                {divisions.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <Label>Penanggung Jawab (PIC)</Label>
                            <Input value={form.data.pic_name} onChange={(e) => form.setData('pic_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Target Pelaksanaan</Label>
                            <Input
                                type="date"
                                value={form.data.target_date}
                                onChange={(e) => form.setData('target_date', e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Status</Label>
                            <Select
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value as WorkProgramItem['status'])}
                            >
                                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Progres Pelaksanaan: {form.data.progress_percent}%</Label>
                        <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={form.data.progress_percent}
                            onChange={(e) => form.setData('progress_percent', Number(e.target.value))}
                            className="w-full accent-sage-600"
                        />
                    </div>

                    <div>
                        <Label>Deskripsi Program</Label>
                        <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </div>
                    <div>
                        <Label>Tujuan</Label>
                        <Textarea value={form.data.objectives} onChange={(e) => form.setData('objectives', e.target.value)} />
                    </div>

                    <div className="flex flex-wrap gap-5 text-sm">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_public}
                                onChange={(e) => form.setData('is_public', e.target.checked)}
                                className="h-4 w-4 rounded text-sage-600"
                            />
                            Tampilkan di Publik
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.is_featured}
                                onChange={(e) => form.setData('is_featured', e.target.checked)}
                                className="h-4 w-4 rounded text-sage-600"
                            />
                            Program Unggulan (Tampil di Beranda)
                        </label>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Program Kerja
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(reviewing)}
                onClose={() => setReviewing(null)}
                title="Disposisi / Catatan Pembina OSIS"
                description={reviewing?.name}
            >
                <form onSubmit={submitReview} className="space-y-4">
                    <div>
                        <Label>Status Disposisi</Label>
                        <Select
                            value={reviewForm.data.pembina_status}
                            onChange={(e) =>
                                reviewForm.setData(
                                    'pembina_status',
                                    e.target.value as 'approved' | 'revision' | 'noted'
                                )
                            }
                        >
                            <option value="approved">Disetujui Pembina</option>
                            <option value="noted">Catatan / Arahan</option>
                            <option value="revision">Perlu Revisi / Perbaikan</option>
                        </Select>
                    </div>
                    <div>
                        <Label>Catatan / Arahan Pembina</Label>
                        <Textarea
                            rows={4}
                            value={reviewForm.data.pembina_note}
                            onChange={(e) => reviewForm.setData('pembina_note', e.target.value)}
                            placeholder="Tuliskan arahan resmi Pembina OSIS untuk program kerja ini..."
                        />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <Button variant="outline" onClick={() => setReviewing(null)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={reviewForm.processing}>
                            {reviewForm.processing ? 'Menyimpan...' : 'Simpan Disposisi'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`${portalBase}/program-kerja/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Program Kerja?"
                description={`Program kerja "${deleting?.name}" akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

