import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Search, RotateCcw } from 'lucide-react';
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
import { CompetitionItem, Paginated, SharedPageProps } from '@/types';

export default function AdminCompetitions({
    competitions,
    events,
    filters,
}: {
    competitions: Paginated<CompetitionItem>;
    events: Array<{ id: number; name: string; period_year: string }>;
    filters: { search?: string; event_id?: string; type?: string; status?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const [search, setSearch] = useState(filters.search || '');
    const [eventId, setEventId] = useState(filters.event_id || '');
    const [type, setType] = useState(filters.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<CompetitionItem | null>(null);
    const [deleting, setDeleting] = useState<CompetitionItem | null>(null);

    const form = useForm<{
        event_id: string | number;
        name: string;
        description: string;
        rules: string;
        requirements: string;
        competition_type: 'individual' | 'team';
        quota: number;
        max_entries_per_class: number;
        schedule: string;
        location: string;
        publication_status: 'draft' | 'published' | 'archived';
        poster: File | null;
    }>({
        event_id: events[0]?.id || '',
        name: '',
        description: '',
        rules: '',
        requirements: '',
        competition_type: 'individual',
        quota: 32,
        max_entries_per_class: 2,
        schedule: '',
        location: '',
        publication_status: 'published',
        poster: null,
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/lomba', { search, event_id: eventId, type }, { preserveState: true, replace: true });
    };

    const resetFilter = () => {
        setSearch('');
        setEventId('');
        setType('');
        router.get('/admin/lomba', {}, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData('event_id', events[0]?.id || '');
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (c: CompetitionItem) => {
        setEditing(c);
        form.setData({
            event_id: c.event_id,
            name: c.name,
            description: c.description || '',
            rules: c.rules || '',
            requirements: c.requirements || '',
            competition_type: c.competition_type,
            quota: c.quota,
            max_entries_per_class: c.max_entries_per_class ?? 2,
            schedule: c.schedule || '',
            location: c.location || '',
            publication_status: c.publication_status,
            poster: null,
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `/admin/lomba/${editing.id}` : '/admin/lomba';
        form.post(url, {
            forceFormData: true,
            onSuccess: () => setModalOpen(false),
        });
    };

    const hasFilters = Boolean(filters.search || filters.event_id || filters.type);

    return (
        <AdminLayout
            title="Manajemen Cabang Lomba"
            breadcrumb="Cabang Lomba"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tambah Lomba
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Cabang Lomba" />

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="relative sm:col-span-4">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama cabang lomba..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Kegiatan</option>
                        {events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                                {ev.name}
                            </option>
                        ))}
                    </Select>
                    <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:col-span-2">
                        <option value="">Semua Jenis</option>
                        <option value="individual">Individu</option>
                        <option value="team">Tim / Kelompok</option>
                    </Select>
                    <div className="flex gap-2 sm:col-span-3">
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

            {competitions.data.length === 0 ? (
                <EmptyState
                    title="Belum ada cabang lomba"
                    description="Tambahkan cabang perlombaan seperti Futsal, Desain Poster, Cerdas Cermat, atau E-Sports."
                    action={
                        canManage ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" /> Tambah Cabang Lomba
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
                                    <th className="px-5 py-3.5">Jenis</th>
                                    <th className="px-5 py-3.5">Peserta / Kuota</th>
                                    <th className="px-5 py-3.5">Jadwal & Lokasi</th>
                                    <th className="px-5 py-3.5">Publikasi</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {competitions.data.map((c) => (
                                    <tr key={c.id} className="hover:bg-[#F7F8FA]">
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-[#26354B]">{c.name}</p>
                                            <p className="text-xs text-[#718096]">{c.event?.name}</p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <StatusBadge status={c.competition_type} />
                                        </td>
                                        <td className="tabular-nums px-5 py-3.5 text-xs font-semibold text-[#26354B]">
                                            {c.participants_count ?? 0} / {c.quota}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#34465B]">
                                            <p>{c.schedule || '-'}</p>
                                            <p className="text-[#718096]">{c.location || '-'}</p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <StatusBadge status={c.publication_status} />
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            {canManage ? (
                                                <div className="inline-flex gap-1">
                                                    <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                                                        <Pencil className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-rose-600 hover:bg-rose-50"
                                                        onClick={() => setDeleting(c)}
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

            <Pagination links={competitions.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Cabang Lomba' : 'Tambah Cabang Lomba'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kegiatan</Label>
                            <Select
                                value={form.data.event_id}
                                onChange={(e) => form.setData('event_id', e.target.value)}
                                required
                            >
                                <option value="">Pilih Kegiatan</option>
                                {events.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.name} ({ev.period_year})
                                    </option>
                                ))}
                            </Select>
                            <FieldError message={form.errors.event_id} />
                        </div>
                        <div>
                            <Label>Nama Cabang Lomba</Label>
                            <Input
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder="Contoh: Futsal Antar Kelas"
                                required
                            />
                            <FieldError message={form.errors.name} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                        <div>
                            <Label>Jenis Lomba</Label>
                            <Select
                                value={form.data.competition_type}
                                onChange={(e) =>
                                    form.setData('competition_type', e.target.value as 'individual' | 'team')
                                }
                            >
                                <option value="individual">Individu</option>
                                <option value="team">Kelompok / Tim</option>
                            </Select>
                            <FieldError message={form.errors.competition_type} />
                        </div>
                        <div>
                            <Label>Total Kuota</Label>
                            <Input
                                type="number"
                                min={1}
                                value={form.data.quota}
                                onChange={(e) => form.setData('quota', Number(e.target.value))}
                                required
                            />
                            <FieldError message={form.errors.quota} />
                        </div>
                        <div>
                            <Label>Maks / Kelas</Label>
                            <Input
                                type="number"
                                min={1}
                                max={10}
                                value={form.data.max_entries_per_class}
                                onChange={(e) => form.setData('max_entries_per_class', Number(e.target.value))}
                                required
                            />
                            <FieldError message={form.errors.max_entries_per_class} />
                        </div>
                        <div>
                            <Label>Status Publikasi</Label>
                            <Select
                                value={form.data.publication_status}
                                onChange={(e) =>
                                    form.setData(
                                        'publication_status',
                                        e.target.value as 'draft' | 'published' | 'archived'
                                    )
                                }
                            >
                                <option value="draft">Draft</option>
                                <option value="published">Terbit</option>
                                <option value="archived">Diarsipkan</option>
                            </Select>
                            <FieldError message={form.errors.publication_status} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Jadwal Pelaksanaan</Label>
                            <Input
                                value={form.data.schedule}
                                onChange={(e) => form.setData('schedule', e.target.value)}
                                placeholder="15 Desember 2026, 08:00 WIB"
                            />
                            <FieldError message={form.errors.schedule} />
                        </div>
                        <div>
                            <Label>Lokasi</Label>
                            <Input
                                value={form.data.location}
                                onChange={(e) => form.setData('location', e.target.value)}
                                placeholder="Lapangan Futsal Sekolah"
                            />
                            <FieldError message={form.errors.location} />
                        </div>
                    </div>

                    <div>
                        <Label>Deskripsi Singkat</Label>
                        <Textarea
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                        <FieldError message={form.errors.description} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Peraturan Lomba</Label>
                            <Textarea
                                value={form.data.rules}
                                onChange={(e) => form.setData('rules', e.target.value)}
                                placeholder="Tuliskan poin-poin peraturan..."
                            />
                            <FieldError message={form.errors.rules} />
                        </div>
                        <div>
                            <Label>Persyaratan Peserta</Label>
                            <Textarea
                                value={form.data.requirements}
                                onChange={(e) => form.setData('requirements', e.target.value)}
                                placeholder="Tuliskan syarat pendaftaran..."
                            />
                            <FieldError message={form.errors.requirements} />
                        </div>
                    </div>

                    <div>
                        <Label>Poster / Gambar Lomba (Opsional, maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('poster', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.poster} />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Cabang Lomba'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/lomba/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Cabang Lomba?"
                description={`Cabang lomba "${deleting?.name}" akan dihapus dari sistem.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}
