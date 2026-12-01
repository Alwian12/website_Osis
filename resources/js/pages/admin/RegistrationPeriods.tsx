import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Clock } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { canManageSecretariat } from '@/lib/permissions';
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
} from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { Paginated, RegistrationPeriodItem, SharedPageProps } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function AdminRegistrationPeriods({
    periods,
    competitions,
}: {
    periods: Paginated<RegistrationPeriodItem>;
    competitions: Array<{ id: number; name: string; quota: number; event?: { id: number; name: string } | null }>;
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<RegistrationPeriodItem | null>(null);
    const [deleting, setDeleting] = useState<RegistrationPeriodItem | null>(null);

    const form = useForm<{
        competition_id: string | number;
        start_at: string;
        end_at: string;
        quota: string | number;
        status: 'upcoming' | 'open' | 'closed' | 'unavailable';
        manual_override: boolean;
    }>({
        competition_id: competitions[0]?.id || '',
        start_at: '',
        end_at: '',
        quota: '',
        status: 'open',
        manual_override: false,
    });

    const toDateTimeLocal = (iso?: string | null) => {
        if (!iso) return '';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        form.setData('competition_id', competitions[0]?.id || '');
        setModalOpen(true);
    };

    const openEdit = (p: RegistrationPeriodItem) => {
        setEditing(p);
        form.clearErrors();
        form.setData({
            competition_id: p.competition_id,
            start_at: toDateTimeLocal(p.start_at),
            end_at: toDateTimeLocal(p.end_at),
            quota: p.quota ?? '',
            status: p.status,
            manual_override: p.manual_override,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/periode/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/admin/periode', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AdminLayout
            title="Manajemen Periode Pendaftaran"
            breadcrumb="Periode Pendaftaran"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tambah Periode
                    </Button>
                ) : undefined
            }
        >
            <Head title="Periode Pendaftaran" />

            <div className="mb-5 rounded-2xl border border-sage-200 bg-sage-50/60 px-4 py-3 text-xs text-sage-900">
                Status pendaftaran dihitung otomatis berdasarkan tanggal & waktu saat ini. Aktifkan{' '}
                <strong>Override Manual</strong> jika pengurus OSIS ingin membuka atau menutup pendaftaran di luar jadwal.
            </div>

            {periods.data.length === 0 ? (
                <EmptyState
                    title="Belum ada periode pendaftaran"
                    description="Atur jadwal mulai dan berakhir pendaftaran untuk setiap cabang lomba."
                    action={
                        canManage ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" /> Tambah Periode
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase tracking-wide text-[#718096]">
                                <tr>
                                    <th className="px-5 py-3.5">Cabang Lomba</th>
                                    <th className="px-5 py-3.5">Mulai</th>
                                    <th className="px-5 py-3.5">Berakhir</th>
                                    <th className="px-5 py-3.5">Kuota</th>
                                    <th className="px-5 py-3.5">Status Efektif</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {periods.data.map((p) => (
                                    <tr key={p.id} className="hover:bg-[#F7F8FA]">
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-[#26354B]">{p.competition?.name}</p>
                                            <p className="text-xs text-[#718096]">{p.competition?.event?.name}</p>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#34465B]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Clock className="h-3.5 w-3.5 text-sage-600" />
                                                {formatDateTime(p.start_at)}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#34465B]">
                                            {formatDateTime(p.end_at)}
                                        </td>
                                        <td className="tabular-nums px-5 py-3.5 text-xs font-semibold">
                                            {p.quota ?? p.competition?.quota ?? '-'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2">
                                                <StatusBadge status={p.effective_status} />
                                                {p.manual_override && (
                                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                                        Manual
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            {canManage ? (
                                                <div className="inline-flex gap-1">
                                                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-rose-600 hover:bg-rose-50"
                                                        onClick={() => setDeleting(p)}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-[#718096]">Read-only</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            <Pagination links={periods.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Periode Pendaftaran' : 'Tambah Periode Pendaftaran'}
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Cabang Lomba</Label>
                        <Select
                            value={form.data.competition_id}
                            onChange={(e) => form.setData('competition_id', e.target.value)}
                            required
                        >
                            {competitions.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name} — {c.event?.name}
                                </option>
                            ))}
                        </Select>
                        <FieldError message={form.errors.competition_id} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Waktu Mulai</Label>
                            <Input
                                type="datetime-local"
                                value={form.data.start_at}
                                onChange={(e) => form.setData('start_at', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.start_at} />
                        </div>
                        <div>
                            <Label>Waktu Berakhir</Label>
                            <Input
                                type="datetime-local"
                                value={form.data.end_at}
                                onChange={(e) => form.setData('end_at', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.end_at} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kuota (Opsional)</Label>
                            <Input
                                type="number"
                                min={1}
                                value={form.data.quota}
                                onChange={(e) => form.setData('quota', e.target.value)}
                                placeholder="Default kuota lomba"
                            />
                            <FieldError message={form.errors.quota} />
                        </div>
                        <div>
                            <Label>Status</Label>
                            <Select
                                value={form.data.status}
                                onChange={(e) =>
                                    form.setData(
                                        'status',
                                        e.target.value as 'upcoming' | 'open' | 'closed' | 'unavailable'
                                    )
                                }
                            >
                                <option value="upcoming">Segera Dibuka</option>
                                <option value="open">Dibuka</option>
                                <option value="closed">Ditutup</option>
                                <option value="unavailable">Belum Tersedia</option>
                            </Select>
                            <FieldError message={form.errors.status} />
                        </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#34465B]">
                        <input
                            type="checkbox"
                            checked={form.data.manual_override}
                            onChange={(e) => form.setData('manual_override', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                        />
                        Override status secara manual (abaikan perhitungan jam otomatis)
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Periode
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/periode/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Periode Pendaftaran?"
                description={`Jadwal periode pendaftaran untuk "${deleting?.competition?.name}" akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}
