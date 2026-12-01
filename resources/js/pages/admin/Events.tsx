import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Archive, Trash2, Search, MapPin, Calendar, RotateCcw } from 'lucide-react';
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
import { EventItem, Paginated, SharedPageProps } from '@/types';
import { formatDate, storageUrl } from '@/lib/utils';

export default function AdminEvents({
    events,
    filters,
}: {
    events: Paginated<EventItem>;
    filters: { search?: string; status?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<EventItem | null>(null);
    const [confirmState, setConfirmState] = useState<{
        open: boolean;
        type: 'archive' | 'delete';
        item: EventItem | null;
    }>({ open: false, type: 'delete', item: null });

    const form = useForm<{
        name: string;
        description: string;
        location: string;
        start_date: string;
        end_date: string;
        period_year: string;
        status: EventItem['status'];
        is_active: boolean;
        poster: File | null;
    }>({
        name: '',
        description: '',
        location: '',
        start_date: '',
        end_date: '',
        period_year: '2026/2027',
        status: 'upcoming',
        is_active: true,
        poster: null,
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/kegiatan', { search, status: statusFilter }, { preserveState: true, replace: true });
    };

    const resetFilter = () => {
        setSearch('');
        setStatusFilter('');
        router.get('/admin/kegiatan', {}, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (ev: EventItem) => {
        setEditing(ev);
        form.setData({
            name: ev.name,
            description: ev.description || '',
            location: ev.location || '',
            start_date: ev.start_date?.slice(0, 10) || '',
            end_date: ev.end_date?.slice(0, 10) || '',
            period_year: ev.period_year,
            status: ev.status,
            is_active: ev.is_active,
            poster: null,
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `/admin/kegiatan/${editing.id}` : '/admin/kegiatan';
        form.post(url, {
            forceFormData: true,
            onSuccess: () => {
                setModalOpen(false);
                form.reset();
            },
        });
    };

    const executeConfirm = () => {
        if (!confirmState.item) return;
        const ev = confirmState.item;
        const onFinish = () => setConfirmState({ open: false, type: 'delete', item: null });
        if (confirmState.type === 'archive') {
            router.patch(`/admin/kegiatan/${ev.id}/arsip`, {}, { onFinish });
        } else {
            router.delete(`/admin/kegiatan/${ev.id}`, { onFinish });
        }
    };

    const hasFilters = Boolean(filters.search || filters.status);

    return (
        <AdminLayout
            title="Manajemen Kegiatan"
            breadcrumb="Kegiatan"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tambah Kegiatan
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Kegiatan" />

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama kegiatan, lokasi, atau periode..."
                            className="pl-10"
                        />
                    </div>
                    <Select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="sm:w-48"
                    >
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="upcoming">Akan Berlangsung</option>
                        <option value="ongoing">Berlangsung</option>
                        <option value="completed">Selesai</option>
                    </Select>
                    <Button type="submit" variant="outline">
                        Filter
                    </Button>
                    {hasFilters && (
                        <Button variant="ghost" onClick={resetFilter}>
                            <RotateCcw className="h-3.5 w-3.5" /> Reset
                        </Button>
                    )}
                </form>
            </Card>

            {events.data.length === 0 ? (
                <EmptyState
                    title="Belum ada kegiatan"
                    description="Buat kegiatan perlombaan OSIS baru seperti Class Meeting atau Pekan Olahraga."
                    action={
                        canManage ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" /> Tambah Kegiatan
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {events.data.map((ev) => {
                        const poster = storageUrl(ev.poster);
                        return (
                            <Card key={ev.id} className="flex flex-col justify-between overflow-hidden">
                                {poster && (
                                    <img
                                        src={poster}
                                        alt={ev.name}
                                        className="h-40 w-full border-b border-[#DCE3EA] object-cover"
                                    />
                                )}
                                <div className="flex flex-1 flex-col justify-between p-5">
                                    <div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <span className="text-[11px] font-semibold uppercase tracking-wider text-sage-700">
                                                    Periode {ev.period_year}
                                                </span>
                                                <h3 className="mt-1 text-base font-bold text-[#26354B]">{ev.name}</h3>
                                            </div>
                                            <StatusBadge status={ev.status} />
                                        </div>
                                        {ev.description && (
                                            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#718096]">
                                                {ev.description}
                                            </p>
                                        )}
                                        <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#34465B]">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                                {formatDate(ev.start_date)} – {formatDate(ev.end_date)}
                                            </span>
                                            {ev.location && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin className="h-3.5 w-3.5 text-sage-600" />
                                                    {ev.location}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-5 flex items-center justify-between border-t border-[#DCE3EA] pt-4">
                                        <span className="text-xs font-semibold text-[#34465B]">
                                            {ev.competitions_count ?? 0} Cabang Lomba •{' '}
                                            <span className={ev.is_active ? 'text-emerald-700' : 'text-slate-500'}>
                                                {ev.is_active ? 'Aktif Publik' : 'Nonaktif'}
                                            </span>
                                        </span>
                                        {canManage && (
                                            <div className="flex items-center gap-1.5">
                                                <Button size="sm" variant="outline" onClick={() => openEdit(ev)}>
                                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => setConfirmState({ open: true, type: 'archive', item: ev })}
                                                    title="Arsipkan"
                                                >
                                                    <Archive className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                    onClick={() => setConfirmState({ open: true, type: 'delete', item: ev })}
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            <Pagination links={events.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Kegiatan' : 'Tambah Kegiatan Baru'}
                description="Lengkapi detail kegiatan perlombaan OSIS."
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Nama Kegiatan</Label>
                        <Input
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder="Contoh: Class Meeting Semester Ganjil 2026"
                            required
                        />
                        <FieldError message={form.errors.name} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Tahun / Periode</Label>
                            <Input
                                value={form.data.period_year}
                                onChange={(e) => form.setData('period_year', e.target.value)}
                                placeholder="2026/2027"
                                required
                            />
                            <FieldError message={form.errors.period_year} />
                        </div>
                        <div>
                            <Label>Status Kegiatan</Label>
                            <Select
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value as EventItem['status'])}
                            >
                                <option value="draft">Draft</option>
                                <option value="upcoming">Akan Berlangsung</option>
                                <option value="ongoing">Berlangsung</option>
                                <option value="completed">Selesai</option>
                                <option value="archived">Diarsipkan</option>
                            </Select>
                            <FieldError message={form.errors.status} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Tanggal Mulai</Label>
                            <Input
                                type="date"
                                value={form.data.start_date}
                                onChange={(e) => form.setData('start_date', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.start_date} />
                        </div>
                        <div>
                            <Label>Tanggal Selesai</Label>
                            <Input
                                type="date"
                                value={form.data.end_date}
                                onChange={(e) => form.setData('end_date', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.end_date} />
                        </div>
                    </div>

                    <div>
                        <Label>Lokasi</Label>
                        <Input
                            value={form.data.location}
                            onChange={(e) => form.setData('location', e.target.value)}
                            placeholder="Lapangan Utama & Aula Sekolah"
                        />
                        <FieldError message={form.errors.location} />
                    </div>

                    <div>
                        <Label>Deskripsi</Label>
                        <Textarea
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                            placeholder="Gambaran umum rangkaian kegiatan..."
                        />
                        <FieldError message={form.errors.description} />
                    </div>

                    <div>
                        <Label>Poster Kegiatan (Opsional, JPG/PNG/WEBP maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('poster', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.poster} />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-[#34465B]">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                        />
                        Aktifkan & tampilkan di halaman publik
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Buat Kegiatan'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={confirmState.open}
                onClose={() => setConfirmState({ open: false, type: 'delete', item: null })}
                onConfirm={executeConfirm}
                title={confirmState.type === 'archive' ? 'Arsipkan Kegiatan?' : 'Hapus Kegiatan?'}
                description={
                    confirmState.type === 'archive'
                        ? `Kegiatan "${confirmState.item?.name}" beserta cabang lombanya akan dipindahkan ke menu Arsip Kegiatan.`
                        : `Kegiatan "${confirmState.item?.name}" akan dihapus dari daftar aktif.`
                }
                confirmLabel={confirmState.type === 'archive' ? 'Ya, Arsipkan' : 'Ya, Hapus'}
                variant={confirmState.type === 'archive' ? 'primary' : 'danger'}
            />
        </AdminLayout>
    );
}
