import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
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
import { canManageSecretariat } from '@/lib/permissions';

interface EkskulRow {
    id: number;
    name: string;
    category: string;
    coach_name?: string | null;
    schedule?: string | null;
    location?: string | null;
    contact_info?: string | null;
    description?: string | null;
    achievements?: string | null;
    is_active: boolean;
    sort_order: number;
}

export default function AdminExtracurriculars({
    extracurriculars,
    categories,
    filters,
}: {
    extracurriculars: Paginated<EkskulRow>;
    categories: string[];
    filters: { search?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);

    const [search, setSearch] = useState(filters.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<EkskulRow | null>(null);
    const [deleting, setDeleting] = useState<EkskulRow | null>(null);

    const form = useForm({
        name: '',
        category: categories[0] || 'Olahraga',
        coach_name: '',
        schedule: '',
        location: '',
        contact_info: '',
        description: '',
        achievements: '',
        is_active: true,
        sort_order: 0,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData({
            name: '',
            category: categories[0] || 'Olahraga',
            coach_name: '',
            schedule: '',
            location: '',
            contact_info: '',
            description: '',
            achievements: '',
            is_active: true,
            sort_order: 0,
        });
        setModalOpen(true);
    };

    const openEdit = (item: EkskulRow) => {
        setEditing(item);
        form.setData({
            name: item.name,
            category: item.category,
            coach_name: item.coach_name || '',
            schedule: item.schedule || '',
            location: item.location || '',
            contact_info: item.contact_info || '',
            description: item.description || '',
            achievements: item.achievements || '',
            is_active: item.is_active,
            sort_order: item.sort_order || 0,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`${portalBase}/ekstrakurikuler/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post(`${portalBase}/ekstrakurikuler`, { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AdminLayout
            title="Ekstrakurikuler Sekolah"
            breadcrumb="Ekstrakurikuler"
            actions={
                canManage ? (
                    <Button size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tambah Ekskul
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Ekstrakurikuler" />

            <Card className="mb-5 p-4">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get(`${portalBase}/ekstrakurikuler`, { search }, { preserveState: true });
                    }}
                    className="flex gap-3"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama ekskul atau pembina..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Cari
                    </Button>
                </form>
            </Card>

            {extracurriculars.data.length === 0 ? (
                <EmptyState
                    title="Belum ada data ekstrakurikuler"
                    description="Tambahkan daftar ekstrakurikuler SMK Negeri 1 Air Putih agar tampil di halaman publik /ekstrakurikuler."
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {extracurriculars.data.map((ek) => (
                        <Card key={ek.id} className="flex flex-col justify-between p-5">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                        <Sparkles className="h-3 w-3 text-amber-500" /> {ek.category}
                                    </span>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                            ek.is_active
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : 'bg-slate-100 text-slate-500'
                                        }`}
                                    >
                                        {ek.is_active ? 'Aktif Publik' : 'Nonaktif'}
                                    </span>
                                </div>
                                <h3 className="mt-2 text-base font-bold text-slate-900">{ek.name}</h3>
                                {ek.description && (
                                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{ek.description}</p>
                                )}
                                <p className="mt-2.5 text-xs text-slate-600">
                                    <strong>Pembina:</strong> {ek.coach_name || '-'} • <strong>Jadwal:</strong>{' '}
                                    {ek.schedule || '-'}
                                </p>
                            </div>

                            {canManage && (
                                <div className="mt-4 flex justify-end gap-1.5 border-t border-slate-200 pt-3">
                                    <Button size="sm" variant="outline" onClick={() => openEdit(ek)}>
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-rose-600 hover:bg-rose-50"
                                        onClick={() => setDeleting(ek)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={extracurriculars.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Ekstrakurikuler' : 'Tambah Ekstrakurikuler Baru'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Ekstrakurikuler</Label>
                            <Input
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.name} />
                        </div>
                        <div>
                            <Label>Kategori</Label>
                            <Select
                                value={form.data.category}
                                onChange={(e) => form.setData('category', e.target.value)}
                            >
                                {categories.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Pembina / Pelatih</Label>
                            <Input
                                value={form.data.coach_name}
                                onChange={(e) => form.setData('coach_name', e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Jadwal Latihan</Label>
                            <Input
                                value={form.data.schedule}
                                onChange={(e) => form.setData('schedule', e.target.value)}
                                placeholder="Contoh: Jumat, 15.00 – 17.00 WIB"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Lokasi Latihan</Label>
                            <Input
                                value={form.data.location}
                                onChange={(e) => form.setData('location', e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Kontak / Cara Daftar</Label>
                            <Input
                                value={form.data.contact_info}
                                onChange={(e) => form.setData('contact_info', e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Deskripsi Kegiatan</Label>
                        <Textarea
                            rows={3}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                    </div>

                    <div>
                        <Label>Sorotan Prestasi (Opsional)</Label>
                        <Textarea
                            rows={2}
                            value={form.data.achievements}
                            onChange={(e) => form.setData('achievements', e.target.value)}
                        />
                    </div>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="h-4 w-4 rounded"
                        />
                        Tampilkan di halaman publik /ekstrakurikuler
                    </label>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`${portalBase}/ekstrakurikuler/${deleting.id}`, {
                        onFinish: () => setDeleting(null),
                    });
                }}
                title="Hapus Ekstrakurikuler?"
                description={`"${deleting?.name}" akan dihapus dari daftar aktif.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

