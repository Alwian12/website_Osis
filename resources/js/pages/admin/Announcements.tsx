import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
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
import { AnnouncementItem, Paginated, SharedPageProps } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function AdminAnnouncements({
    announcements,
    events,
    competitions,
    filters,
}: {
    announcements: Paginated<AnnouncementItem>;
    events: Array<{ id: number; name: string }>;
    competitions: Array<{ id: number; event_id: number; name: string }>;
    filters: { search?: string; status?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AnnouncementItem | null>(null);
    const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);

    const form = useForm<{
        event_id: string | number;
        competition_id: string | number;
        title: string;
        content: string;
        publication_status: 'draft' | 'scheduled' | 'published' | 'archived';
        published_at: string;
        image: File | null;
    }>({
        event_id: '',
        competition_id: '',
        title: '',
        content: '',
        publication_status: 'published',
        published_at: '',
        image: null,
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/pengumuman', { search, status }, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        setModalOpen(true);
    };

    const openEdit = (a: AnnouncementItem) => {
        setEditing(a);
        form.setData({
            event_id: a.event_id || '',
            competition_id: a.competition_id || '',
            title: a.title,
            content: a.content,
            publication_status: a.publication_status || 'draft',
            published_at: a.published_at ? a.published_at.slice(0, 16) : '',
            image: null,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `/admin/pengumuman/${editing.id}` : '/admin/pengumuman';
        form.post(url, {
            forceFormData: true,
            onSuccess: () => setModalOpen(false),
        });
    };

    return (
        <AdminLayout
            title="Manajemen Pengumuman"
            breadcrumb="Pengumuman"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Buat Pengumuman
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Pengumuman" />

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul pengumuman..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-44">
                        <option value="">Semua Status</option>
                        <option value="draft">Draft</option>
                        <option value="scheduled">Terjadwal</option>
                        <option value="published">Terbit</option>
                        <option value="archived">Diarsipkan</option>
                    </Select>
                    <Button type="submit" variant="outline">
                        Filter
                    </Button>
                </form>
            </Card>

            {announcements.data.length === 0 ? (
                <EmptyState
                    title="Belum ada pengumuman"
                    description="Buat pengumuman resmi terkait jadwal technical meeting, perubahan informasi, atau pengingat pendaftaran."
                    action={
                        canManage ? (
                            <Button onClick={openCreate}>
                                <Plus className="h-4 w-4" /> Buat Pengumuman
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <div className="space-y-3">
                    {announcements.data.map((a) => (
                        <Card key={a.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge status={a.publication_status} />
                                    {a.event && (
                                        <span className="rounded-full bg-[#E7ECF1] px-2.5 py-0.5 text-[11px] font-medium text-[#34465B]">
                                            {a.event.name}
                                        </span>
                                    )}
                                    {a.competition && (
                                        <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-medium text-sage-700">
                                            {a.competition.name}
                                        </span>
                                    )}
                                </div>
                                <h3 className="mt-2 text-base font-bold text-[#26354B]">{a.title}</h3>
                                <p className="mt-1 line-clamp-2 text-xs text-[#718096]">{a.content}</p>
                                <p className="mt-2 text-[11px] text-[#718096]">
                                    Publikasi: {formatDateTime(a.published_at)} • Oleh {a.creator?.name || 'Admin'}
                                </p>
                            </div>
                            {canManage && (
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <Button size="sm" variant="outline" onClick={() => openEdit(a)}>
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-rose-600 hover:bg-rose-50"
                                        onClick={() => setDeleting(a)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={announcements.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Judul Pengumuman</Label>
                        <Input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Contoh: Jadwal Technical Meeting Cabang Futsal"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kegiatan Terkait (Opsional)</Label>
                            <Select
                                value={form.data.event_id}
                                onChange={(e) => form.setData('event_id', e.target.value)}
                            >
                                <option value="">Umum / Semua Kegiatan</option>
                                {events.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Cabang Lomba Terkait (Opsional)</Label>
                            <Select
                                value={form.data.competition_id}
                                onChange={(e) => form.setData('competition_id', e.target.value)}
                            >
                                <option value="">Semua Lomba</option>
                                {competitions.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Status Publikasi</Label>
                            <Select
                                value={form.data.publication_status}
                                onChange={(e) =>
                                    form.setData(
                                        'publication_status',
                                        e.target.value as 'draft' | 'scheduled' | 'published' | 'archived'
                                    )
                                }
                            >
                                <option value="draft">Draft</option>
                                <option value="scheduled">Terjadwal</option>
                                <option value="published">Terbitkan Sekarang</option>
                                <option value="archived">Diarsipkan</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Waktu Publikasi (Opsional / Untuk Terjadwal)</Label>
                            <Input
                                type="datetime-local"
                                value={form.data.published_at}
                                onChange={(e) => form.setData('published_at', e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Isi Pengumuman</Label>
                        <Textarea
                            className="min-h-[160px]"
                            value={form.data.content}
                            onChange={(e) => form.setData('content', e.target.value)}
                            required
                        />
                    </div>

                    <div>
                        <Label>Gambar / Lampiran Visual (Opsional)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('image', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.image} />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan Pengumuman
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/pengumuman/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Pengumuman?"
                description={`Pengumuman "${deleting?.title}" akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

