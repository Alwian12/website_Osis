import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    Pencil,
    Trash2,
    Search,
    Download,
    Eye,
    EyeOff,
    CheckCircle2,
    ArrowUpDown,
    RotateCcw,
    CheckSquare,
} from 'lucide-react';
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
    Textarea,
} from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { Paginated, ParticipantItem, SchoolClassItem, SharedPageProps } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function AdminParticipants({
    participants,
    competitions,
    schoolClasses = [],
    filters,
}: {
    participants: Paginated<ParticipantItem>;
    competitions: Array<{ id: number; name: string; competition_type: 'individual' | 'team'; event?: { name: string } | null }>;
    schoolClasses?: SchoolClassItem[];
    filters: {
        search?: string;
        competition_id?: string;
        verification_status?: string;
        public_visibility?: string;
        sort?: string;
        dir?: string;
    };
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);
    const [search, setSearch] = useState(filters.search || '');
    const [competitionId, setCompetitionId] = useState(filters.competition_id || '');
    const [statusFilter, setStatusFilter] = useState(filters.verification_status || '');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [statusModal, setStatusModal] = useState<ParticipantItem | null>(null);
    const [editing, setEditing] = useState<ParticipantItem | null>(null);
    const [deleting, setDeleting] = useState<ParticipantItem | null>(null);

    const form = useForm({
        competition_id: competitions[0]?.id || '',
        school_class_id: (schoolClasses[0]?.id || '') as number | string,
        full_name: '',
        class: schoolClasses[0]?.name || '',
        team_name: '',
        members: '',
        verification_status: 'pending_verification',
        public_visibility: false,
        notes: '',
    });

    const statusForm = useForm({
        verification_status: 'accepted',
        public_visibility: true,
        notes: '',
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/peserta',
            { search, competition_id: competitionId, verification_status: statusFilter, sort: filters.sort, dir: filters.dir },
            { preserveState: true, replace: true }
        );
    };

    const resetFilter = () => {
        setSearch('');
        setCompetitionId('');
        setStatusFilter('');
        router.get('/admin/peserta', {}, { preserveState: true, replace: true });
    };

    const toggleSort = (column: string) => {
        const nextDir = filters.sort === column && filters.dir === 'asc' ? 'desc' : 'asc';
        router.get(
            '/admin/peserta',
            { ...filters, sort: column, dir: nextDir },
            { preserveState: true, replace: true }
        );
    };

    const toggleSelect = (id: number) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const toggleSelectAll = () => {
        if (selectedIds.length === participants.data.length) {
            setSelectedIds([]);
        } else {
            setSelectedIds(participants.data.map((p) => p.id));
        }
    };

    const runBulkAction = (verification_status: string, public_visibility: boolean) => {
        if (selectedIds.length === 0) return;
        router.post(
            '/admin/peserta/bulk-status',
            { ids: selectedIds, verification_status, public_visibility },
            { onSuccess: () => setSelectedIds([]) }
        );
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData({
            competition_id: competitions[0]?.id || '',
            school_class_id: schoolClasses[0]?.id || '',
            full_name: '',
            class: schoolClasses[0]?.name || '',
            team_name: '',
            members: '',
            verification_status: 'pending_verification',
            public_visibility: false,
            notes: '',
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (p: ParticipantItem) => {
        setEditing(p);
        form.setData({
            competition_id: p.competition_id,
            school_class_id: p.school_class_id || '',
            full_name: p.full_name,
            class: p.class,
            team_name: p.team_name || '',
            members: p.members || '',
            verification_status: p.verification_status || 'pending_verification',
            public_visibility: Boolean(p.public_visibility),
            notes: p.notes || '',
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const openStatusModal = (p: ParticipantItem) => {
        setStatusModal(p);
        statusForm.setData({
            verification_status: p.verification_status || 'pending_verification',
            public_visibility: Boolean(p.public_visibility),
            notes: p.notes || '',
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/peserta/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/admin/peserta', { onSuccess: () => setModalOpen(false) });
        }
    };

    const submitStatus = (e: React.FormEvent) => {
        e.preventDefault();
        if (!statusModal) return;
        statusForm.patch(`/admin/peserta/${statusModal.id}/status`, {
            onSuccess: () => setStatusModal(null),
        });
    };

    const exportUrl = (format: 'xlsx' | 'csv') => {
        const params = new URLSearchParams({ format });
        if (competitionId) params.set('competition_id', competitionId);
        if (statusFilter) params.set('verification_status', statusFilter);
        return `${portalBase}/statistik/ekspor?${params.toString()}`;
    };

    const hasFilters = Boolean(filters.search || filters.competition_id || filters.verification_status);

    return (
        <AdminLayout
            title="Manajemen Peserta"
            breadcrumb="Peserta"
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href={exportUrl('xlsx')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9D3DE] bg-white px-3 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                    >
                        <Download className="h-3.5 w-3.5" /> Excel
                    </a>
                    <a
                        href={exportUrl('csv')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9D3DE] bg-white px-3 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                    >
                        <Download className="h-3.5 w-3.5" /> CSV
                    </a>
                    {canManage && (
                        <Button onClick={openCreate}>
                            <Plus className="h-4 w-4" /> Tambah Peserta
                        </Button>
                    )}
                </div>
            }
        >
            <Head title="Manajemen Peserta" />

            <Card className="mb-5 p-4">
                <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="relative sm:col-span-4">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, kelas, tim, atau no. daftar..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={competitionId} onChange={(e) => setCompetitionId(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Cabang Lomba</option>
                        {competitions.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </Select>
                    <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Status Verifikasi</option>
                        <option value="pending_verification">Menunggu Verifikasi</option>
                        <option value="under_review">Sedang Diperiksa</option>
                        <option value="needs_revision">Perlu Revisi</option>
                        <option value="accepted">Diterima</option>
                        <option value="rejected">Ditolak</option>
                    </Select>
                    <div className="flex gap-2 sm:col-span-2">
                        <Button type="submit" variant="outline" className="flex-1">
                            Filter
                        </Button>
                        {hasFilters && (
                            <Button variant="ghost" onClick={resetFilter} title="Reset Filter">
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </form>
            </Card>

            {/* Bulk Action Bar */}
            {canManage && selectedIds.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-300 bg-sage-50 px-4 py-3 text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-sage-900">
                        <CheckSquare className="h-4 w-4 text-sage-700" />
                        {selectedIds.length} peserta dipilih
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" onClick={() => runBulkAction('accepted', true)}>
                            Terima & Publikasikan
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => runBulkAction('under_review', false)}>
                            Tandai Sedang Diperiksa
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
                            Batal Pilih
                        </Button>
                    </div>
                </div>
            )}

            {participants.data.length === 0 ? (
                <EmptyState
                    title="Belum ada peserta ditemukan"
                    description="Tambahkan data peserta baru yang telah mendaftar melalui pengurus OSIS."
                    action={
                        canManage ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" /> Tambah Peserta
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <>
                    {/* Desktop Table */}
                    <Card className="hidden overflow-hidden md:block">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase tracking-wide text-[#718096]">
                                    <tr>
                                        <th className="w-10 px-4 py-3.5">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    participants.data.length > 0 &&
                                                    selectedIds.length === participants.data.length
                                                }
                                                onChange={toggleSelectAll}
                                                className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                                            />
                                        </th>
                                        <th className="px-4 py-3.5">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort('full_name')}
                                                className="inline-flex items-center gap-1 hover:text-[#26354B]"
                                            >
                                                No. Daftar & Peserta <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3.5">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort('class')}
                                                className="inline-flex items-center gap-1 hover:text-[#26354B]"
                                            >
                                                Kelas <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3.5">
                                            <button
                                                type="button"
                                                onClick={() => toggleSort('registered_at')}
                                                className="inline-flex items-center gap-1 hover:text-[#26354B]"
                                            >
                                                Cabang Lomba <ArrowUpDown className="h-3 w-3" />
                                            </button>
                                        </th>
                                        <th className="px-4 py-3.5">Status Verifikasi</th>
                                        <th className="px-4 py-3.5">Publik</th>
                                        <th className="px-4 py-3.5 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#DCE3EA]">
                                    {participants.data.map((p) => (
                                        <tr key={p.id} className="hover:bg-[#F7F8FA]">
                                            <td className="px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(p.id)}
                                                    onChange={() => toggleSelect(p.id)}
                                                    className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <p className="font-semibold text-[#26354B]">{p.full_name}</p>
                                                <p className="font-mono text-[11px] text-[#718096]">
                                                    {p.registration_number}
                                                    {p.team_name ? ` • Tim: ${p.team_name}` : ''}
                                                </p>
                                                {p.notes && (
                                                    <p className="mt-0.5 text-[11px] italic text-amber-700">
                                                        Catatan: {p.notes}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs font-semibold text-[#34465B]">{p.class}</td>
                                            <td className="px-4 py-3.5">
                                                <p className="text-xs font-medium text-[#26354B]">{p.competition?.name}</p>
                                                <p className="text-[11px] text-[#718096]">
                                                    {formatDateTime(p.registered_at)}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <StatusBadge status={p.verification_status} />
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {p.public_visibility ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                        <Eye className="h-3 w-3" /> Tampil
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                                        <EyeOff className="h-3 w-3" /> Privat
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                {canManage ? (
                                                    <div className="inline-flex gap-1">
                                                        <Button
                                                            size="sm"
                                                            variant="secondary"
                                                            onClick={() => openStatusModal(p)}
                                                            title="Verifikasi Status"
                                                        >
                                                            <CheckCircle2 className="h-3.5 w-3.5" /> Status
                                                        </Button>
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

                    {/* Mobile Cards */}
                    <div className="space-y-3 md:hidden">
                        {participants.data.map((p) => (
                            <Card key={p.id} className="p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <p className="font-bold text-[#26354B]">
                                            {p.full_name} <span className="text-xs font-semibold text-sage-700">({p.class})</span>
                                        </p>
                                        <p className="text-xs text-[#718096]">{p.competition?.name}</p>
                                    </div>
                                    <StatusBadge status={p.verification_status} />
                                </div>
                                <div className="mt-3 flex items-center justify-between border-t border-[#DCE3EA] pt-3">
                                    <span className="text-[11px] font-medium text-[#718096]">
                                        {p.public_visibility ? 'Publik: Tampil' : 'Publik: Privat'}
                                    </span>
                                    {canManage && (
                                        <div className="flex gap-1.5">
                                            <Button size="sm" variant="secondary" onClick={() => openStatusModal(p)}>
                                                Status
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                                                Edit
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-rose-600"
                                                onClick={() => setDeleting(p)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        ))}
                    </div>
                </>
            )}

            <Pagination links={participants.links} />

            {/* Create / Edit Modal */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Data Peserta' : 'Tambah Peserta Baru'}
                description="Sistem otomatis memeriksa kuota dan mencegah duplikasi nama/tim pada cabang lomba yang sama."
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
                                    {c.name} ({c.competition_type === 'team' ? 'Tim' : 'Individu'})
                                </option>
                            ))}
                        </Select>
                        <FieldError message={form.errors.competition_id} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Lengkap Peserta</Label>
                            <Input
                                value={form.data.full_name}
                                onChange={(e) => form.setData('full_name', e.target.value)}
                                placeholder="Andi Saputra"
                                required
                            />
                            <FieldError message={form.errors.full_name} />
                        </div>
                        <div>
                            <Label>Kelas</Label>
                            {schoolClasses.length > 0 ? (
                                <Select
                                    value={form.data.school_class_id}
                                    onChange={(e) => {
                                        const id = e.target.value;
                                        const found = schoolClasses.find((sc) => String(sc.id) === id);
                                        form.setData({
                                            ...form.data,
                                            school_class_id: id,
                                            class: found ? found.name : form.data.class,
                                        });
                                    }}
                                    required
                                >
                                    <option value="">Pilih Kelas SMK</option>
                                    {schoolClasses.map((sc) => (
                                        <option key={sc.id} value={sc.id}>
                                            {sc.name}
                                        </option>
                                    ))}
                                </Select>
                            ) : (
                                <Input
                                    value={form.data.class}
                                    onChange={(e) => form.setData('class', e.target.value)}
                                    placeholder="X RPL 1"
                                    required
                                />
                            )}
                            <FieldError message={form.errors.class || form.errors.school_class_id} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Tim (Jika Lomba Tim)</Label>
                            <Input
                                value={form.data.team_name}
                                onChange={(e) => form.setData('team_name', e.target.value)}
                                placeholder="Opsional"
                            />
                            <FieldError message={form.errors.team_name} />
                        </div>
                        <div>
                            <Label>Status Verifikasi</Label>
                            <Select
                                value={form.data.verification_status}
                                onChange={(e) => form.setData('verification_status', e.target.value)}
                            >
                                <option value="pending_verification">Menunggu Verifikasi</option>
                                <option value="under_review">Sedang Diperiksa</option>
                                <option value="needs_revision">Perlu Revisi</option>
                                <option value="accepted">Diterima</option>
                                <option value="rejected">Ditolak</option>
                            </Select>
                            <FieldError message={form.errors.verification_status} />
                        </div>
                    </div>

                    <div>
                        <Label>Catatan Internal (Tidak Tampil ke Publik)</Label>
                        <Textarea
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                            placeholder="Catatan verifikasi khusus pengurus OSIS..."
                        />
                        <FieldError message={form.errors.notes} />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#34465B]">
                        <input
                            type="checkbox"
                            checked={form.data.public_visibility}
                            disabled={form.data.verification_status !== 'accepted'}
                            onChange={(e) => form.setData('public_visibility', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600 disabled:opacity-40"
                        />
                        Tampilkan nama & kelas di Daftar Peserta Publik (khusus status Diterima)
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Peserta'}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Quick Status Verification Modal */}
            <Modal
                open={Boolean(statusModal)}
                onClose={() => setStatusModal(null)}
                title="Ubah Status Verifikasi"
                description={statusModal ? `${statusModal.full_name} (${statusModal.class})` : ''}
            >
                <form onSubmit={submitStatus} className="space-y-4">
                    <div>
                        <Label>Status Verifikasi</Label>
                        <Select
                            value={statusForm.data.verification_status}
                            onChange={(e) => {
                                const val = e.target.value;
                                statusForm.setData({
                                    ...statusForm.data,
                                    verification_status: val,
                                    public_visibility: val === 'accepted' ? statusForm.data.public_visibility : false,
                                });
                            }}
                        >
                            <option value="pending_verification">Menunggu Verifikasi</option>
                            <option value="under_review">Sedang Diperiksa</option>
                            <option value="needs_revision">Perlu Revisi</option>
                            <option value="accepted">Diterima</option>
                            <option value="rejected">Ditolak</option>
                        </Select>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#34465B]">
                        <input
                            type="checkbox"
                            checked={statusForm.data.public_visibility}
                            disabled={statusForm.data.verification_status !== 'accepted'}
                            onChange={(e) => statusForm.setData('public_visibility', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600 disabled:opacity-40"
                        />
                        Setujui untuk tampil di Daftar Peserta Publik
                    </label>

                    <div>
                        <Label>Catatan Internal</Label>
                        <Textarea
                            value={statusForm.data.notes}
                            onChange={(e) => statusForm.setData('notes', e.target.value)}
                            placeholder="Alasan revisi atau catatan pemeriksaan..."
                        />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setStatusModal(null)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={statusForm.processing}>
                            Simpan Status
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/peserta/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Data Peserta?"
                description={`Data peserta "${deleting?.full_name}" (${deleting?.class}) akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}
