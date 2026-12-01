import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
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
import { StatusBadge } from '@/components/StatusBadge';
import { Paginated, SharedPageProps } from '@/types';
import { hasPermission } from '@/lib/permissions';
import { formatDateTime } from '@/lib/utils';

interface ArticleRow {
    id: number;
    title: string;
    slug: string;
    category: 'berita' | 'artikel' | 'liputan' | 'prestasi';
    excerpt?: string | null;
    content: string;
    status: 'draft' | 'pending_review' | 'published' | 'archived';
    published_at?: string | null;
    author?: { id: number; name: string } | null;
}

export default function AdminArticles({ articles }: { articles: Paginated<ArticleRow> }) {
    const { props } = usePage<SharedPageProps>();
    const admin = props.auth?.admin;
    const portalBase = `/${admin?.portal_prefix || 'admin'}`;
    const canCreate = hasPermission(admin, 'articles.create');
    const canPublish = hasPermission(admin, 'articles.publish');

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<ArticleRow | null>(null);
    const [deleting, setDeleting] = useState<ArticleRow | null>(null);

    const form = useForm<{
        title: string;
        category: ArticleRow['category'];
        excerpt: string;
        content: string;
        status: ArticleRow['status'];
        cover_image: File | null;
    }>({
        title: '',
        category: 'berita',
        excerpt: '',
        content: '',
        status: canPublish ? 'published' : 'pending_review',
        cover_image: null,
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData('status', canPublish ? 'published' : 'pending_review');
        setModalOpen(true);
    };

    const openEdit = (a: ArticleRow) => {
        setEditing(a);
        form.setData({
            title: a.title,
            category: a.category,
            excerpt: a.excerpt || '',
            content: a.content,
            status: a.status,
            cover_image: null,
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `${portalBase}/berita/${editing.id}` : `${portalBase}/berita`;
        form.post(url, {
            forceFormData: true,
            onSuccess: () => setModalOpen(false),
        });
    };

    const publishArticle = (a: ArticleRow) => {
        router.patch(`${portalBase}/berita/${a.id}/terbitkan`);
    };

    return (
        <AdminLayout
            title="Manajemen Berita & Artikel"
            breadcrumb="Berita & Artikel"
            actions={
                canCreate ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Tulis Berita
                    </Button>
                ) : undefined
            }
        >
            <Head title="Berita & Artikel" />

            {articles.data.length === 0 ? (
                <EmptyState title="Belum ada berita atau artikel" description="Publikasikan liputan kegiatan dan prestasi siswa OSIS." />
            ) : (
                <div className="space-y-3">
                    {articles.data.map((a) => (
                        <Card key={a.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <StatusBadge status={a.status} />
                                    <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-sage-800">
                                        {a.category}
                                    </span>
                                </div>
                                <h3 className="mt-2 text-base font-bold text-[#26354B]">{a.title}</h3>
                                {a.excerpt && <p className="mt-1 line-clamp-2 text-xs text-[#718096]">{a.excerpt}</p>}
                                <p className="mt-2 text-[11px] text-[#718096]">
                                    Penulis: {a.author?.name || 'Pengurus'} • {formatDateTime(a.published_at)}
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap gap-1.5">
                                {canPublish && a.status !== 'published' && (
                                    <Button
                                        size="sm"
                                        onClick={() => publishArticle(a)}
                                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                                    >
                                        <CheckCircle2 className="h-3.5 w-3.5" /> Terbitkan
                                    </Button>
                                )}
                                {canCreate && (canPublish || (a.author?.id === admin?.id && a.status !== 'published')) && (
                                    <Button size="sm" variant="outline" onClick={() => openEdit(a)}>
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                    </Button>
                                )}
                                {canPublish && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-rose-600 hover:bg-rose-50"
                                        onClick={() => setDeleting(a)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={articles.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Berita / Artikel' : 'Tulis Berita / Artikel Baru'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Judul</Label>
                        <Input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                        <FieldError message={form.errors.title} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kategori</Label>
                            <Select
                                value={form.data.category}
                                onChange={(e) => form.setData('category', e.target.value as ArticleRow['category'])}
                            >
                                <option value="berita">Berita</option>
                                <option value="artikel">Artikel</option>
                                <option value="liputan">Liputan Kegiatan</option>
                                <option value="prestasi">Prestasi Siswa</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Status Publikasi</Label>
                            <Select
                                value={form.data.status}
                                onChange={(e) => form.setData('status', e.target.value as ArticleRow['status'])}
                            >
                                <option value="draft">Draft</option>
                                <option value="pending_review">Ajukan Persetujuan</option>
                                {canPublish && <option value="published">Terbitkan Sekarang</option>}
                                <option value="archived">Diarsipkan</option>
                            </Select>
                        </div>
                    </div>
                    <div>
                        <Label>Ringkasan Singkat</Label>
                        <Textarea
                            className="min-h-[68px]"
                            value={form.data.excerpt}
                            onChange={(e) => form.setData('excerpt', e.target.value)}
                        />
                    </div>
                    <div>
                        <Label>Isi Berita / Artikel</Label>
                        <Textarea
                            className="min-h-[160px]"
                            value={form.data.content}
                            onChange={(e) => form.setData('content', e.target.value)}
                            required
                        />
                        <FieldError message={form.errors.content} />
                    </div>
                    <div>
                        <Label>Gambar Utama (Opsional, maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('cover_image', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.cover_image} />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Simpan
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/berita/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Berita?"
                description={`Berita "${deleting?.title}" akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

