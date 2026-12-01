import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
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
import { formatDate, storageUrl } from '@/lib/utils';

interface GalleryRow {
    id: number;
    title: string;
    category: string;
    description?: string | null;
    image_path: string;
    activity_date?: string | null;
    is_public: boolean;
    uploaded_by?: number | null;
    uploader?: { id: number; name: string } | null;
    period?: { name: string } | null;
}

export default function AdminGalleries({
    galleries,
    periods,
    events,
}: {
    galleries: Paginated<GalleryRow>;
    periods: Array<{ id: number; name: string }>;
    events: Array<{ id: number; name: string }>;
}) {
    const { props } = usePage<SharedPageProps>();
    const admin = props.auth?.admin;
    const canManage = hasPermission(admin, 'galleries.manage');
    const canApprove = canManageSecretariat(admin);
    const isKetuaBidang = admin?.role === 'ketua_bidang';
    const isSekbid = isKetuaBidang || admin?.role === 'anggota_bidang';

    const canDeleteItem = (g: GalleryRow) => {
        if (!canManage) return false;
        if (canApprove) return true;
        if (g.is_public) return false;
        if (isKetuaBidang) return true;
        return g.uploaded_by === admin?.id;
    };

    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState<GalleryRow | null>(null);

    const form = useForm<{
        title: string;
        category: string;
        description: string;
        activity_date: string;
        period_id: string | number;
        event_id: string | number;
        is_public: boolean;
        image: File | null;
    }>({
        title: '',
        category: 'Kegiatan',
        description: '',
        activity_date: '',
        period_id: periods[0]?.id || '',
        event_id: '',
        is_public: true,
        image: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/dokumentasi', {
            forceFormData: true,
            onSuccess: () => {
                form.reset();
                setModalOpen(false);
            },
        });
    };

    return (
        <AdminLayout
            title="Galeri Dokumentasi Kegiatan"
            breadcrumb="Dokumentasi"
            actions={
                canManage ? (
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4" /> Unggah Foto
                    </Button>
                ) : undefined
            }
        >
            <Head title="Galeri Dokumentasi" />

            {isSekbid && (
                <div className="mb-5 rounded-2xl border border-[#B5A58A]/50 bg-[#F7F8FA] px-4 py-3 text-xs text-[#34465B]">
                    <strong className="text-[#26354B]">Alur Upload Bukti Dokumentasi:</strong> Foto yang Anda unggah akan
                    berstatus <strong>Menunggu ACC Sekretaris</strong> dan otomatis tampil di Galeri Website Publik setelah
                    disetujui Sekretaris.
                </div>
            )}

            {galleries.data.length === 0 ? (
                <EmptyState
                    title="Belum ada foto dokumentasi"
                    description="Unggah dokumentasi kegiatan OSIS agar tampil di halaman Galeri Publik."
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {galleries.data.map((g) => (
                        <Card key={g.id} className="overflow-hidden">
                            <img
                                src={storageUrl(g.image_path) || ''}
                                alt={g.title}
                                className="h-48 w-full object-cover"
                            />
                            <div className="p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded-full bg-[#DCE3EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#26354B]">
                                            {g.category}
                                        </span>
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                                g.is_public
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {g.is_public ? 'Tayang Publik' : 'Menunggu ACC'}
                                        </span>
                                    </div>
                                    {canDeleteItem(g) && (
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-rose-600 hover:bg-rose-50"
                                            onClick={() => setDeleting(g)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                                <h3 className="mt-2 text-sm font-bold text-[#26354B]">{g.title}</h3>
                                {g.description && (
                                    <p className="mt-1 line-clamp-2 text-xs text-[#718096]">{g.description}</p>
                                )}
                                <p className="mt-2 text-[11px] text-[#718096]">
                                    {formatDate(g.activity_date)} {g.period ? `• ${g.period.name}` : ''}
                                    {g.uploader?.name ? ` • Oleh ${g.uploader.name}` : ''}
                                </p>
                                {canApprove && !g.is_public && (
                                    <div className="mt-3 border-t border-[#DCE3EA] pt-3">
                                        <Button
                                            size="sm"
                                            className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
                                            onClick={() =>
                                                router.patch(`/admin/dokumentasi/${g.id}/approve`, {}, { preserveScroll: true })
                                            }
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" /> ACC &amp; Tayangkan ke Publik
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={galleries.links} />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Unggah Dokumentasi Foto">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Judul Foto / Kegiatan</Label>
                        <Input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                        <FieldError message={form.errors.title} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kategori</Label>
                            <Input
                                value={form.data.category}
                                onChange={(e) => form.setData('category', e.target.value)}
                                placeholder="Class Meeting / Upacara / LDKS"
                                required
                            />
                        </div>
                        <div>
                            <Label>Tanggal Kegiatan</Label>
                            <Input
                                type="date"
                                value={form.data.activity_date}
                                onChange={(e) => form.setData('activity_date', e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Periode</Label>
                            <Select value={form.data.period_id} onChange={(e) => form.setData('period_id', e.target.value)}>
                                <option value="">Pilih Periode</option>
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Kegiatan Terkait (Opsional)</Label>
                            <Select value={form.data.event_id} onChange={(e) => form.setData('event_id', e.target.value)}>
                                <option value="">Umum</option>
                                {events.map((ev) => (
                                    <option key={ev.id} value={ev.id}>
                                        {ev.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>
                    <div>
                        <Label>Keterangan</Label>
                        <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </div>
                    <div>
                        <Label>File Foto (JPG/PNG/WEBP maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('image', e.target.files?.[0] || null)}
                            required
                        />
                        <FieldError message={form.errors.image} />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Unggah
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/dokumentasi/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Foto Dokumentasi?"
                description={`Foto "${deleting?.title}" akan dihapus permanen.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

