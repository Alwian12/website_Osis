import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Download, Trash2, Lock, Globe, FileText } from 'lucide-react';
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
import { hasPermission } from '@/lib/permissions';
import { formatDate } from '@/lib/utils';

const CATEGORY_LABELS: Record<string, string> = {
    ad_art: 'AD / ART',
    proposal: 'Proposal',
    laporan_kegiatan: 'Laporan Kegiatan',
    notulen: 'Notulen Rapat',
    surat_masuk: 'Surat Masuk',
    surat_keluar: 'Surat Keluar',
    administrasi: 'Administrasi',
    keuangan: 'Keuangan',
    lainnya: 'Lainnya',
};

interface DocumentRow {
    id: number;
    title: string;
    description?: string | null;
    category: string;
    access_level: 'public' | 'internal';
    original_filename: string;
    file_size: number;
    created_at: string;
    uploader?: { name: string } | null;
}

export default function AdminDocuments({
    documents,
    periods,
}: {
    documents: Paginated<DocumentRow>;
    periods: Array<{ id: number; name: string }>;
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canUpload = hasPermission(props.auth?.admin, 'documents.upload');
    const canManage = hasPermission(props.auth?.admin, 'documents.manage');

    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState<DocumentRow | null>(null);

    const form = useForm<{
        title: string;
        description: string;
        category: string;
        access_level: 'public' | 'internal';
        period_id: string | number;
        file: File | null;
    }>({
        title: '',
        description: '',
        category: 'ad_art',
        access_level: 'internal',
        period_id: periods[0]?.id || '',
        file: null,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/dokumen', {
            forceFormData: true,
            onSuccess: () => {
                form.reset();
                setModalOpen(false);
            },
        });
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / 1048576).toFixed(1)} MB`;
    };

    return (
        <AdminLayout
            title="Manajemen Dokumen & AD/ART"
            breadcrumb="Dokumen"
            actions={
                canUpload ? (
                    <Button onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4" /> Unggah Dokumen
                    </Button>
                ) : undefined
            }
        >
            <Head title="Dokumen Organisasi" />

            <div className="mb-5 rounded-2xl border border-sage-200 bg-sage-50/60 px-4 py-3 text-xs text-sage-900">
                Seluruh dokumen disimpan di <strong>private storage</strong>. Dokumen bertanda <strong>Internal</strong>{' '}
                tidak dapat diunduh oleh pengunjung publik.
            </div>

            {documents.data.length === 0 ? (
                <EmptyState title="Belum ada dokumen tersimpan" description="Unggah AD/ART, proposal, notulen, atau laporan kegiatan." />
            ) : (
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                <tr>
                                    <th className="px-5 py-3.5">Dokumen</th>
                                    <th className="px-5 py-3.5">Kategori</th>
                                    <th className="px-5 py-3.5">Akses</th>
                                    <th className="px-5 py-3.5">Ukuran & Tanggal</th>
                                    <th className="px-5 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {documents.data.map((d) => (
                                    <tr key={d.id} className="hover:bg-[#F7F8FA]">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-start gap-2.5">
                                                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
                                                <div>
                                                    <p className="font-semibold text-[#26354B]">{d.title}</p>
                                                    <p className="text-[11px] text-[#718096]">{d.original_filename}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs font-medium text-[#34465B]">
                                            {CATEGORY_LABELS[d.category] || d.category}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {d.access_level === 'public' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                    <Globe className="h-3 w-3" /> Publik
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                                                    <Lock className="h-3 w-3" /> Internal
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#718096]">
                                            {formatSize(d.file_size)} • {formatDate(d.created_at)}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <div className="inline-flex gap-1">
                                                <a
                                                    href={`${portalBase}/dokumen/${d.id}/unduh`}
                                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C9D3DE] bg-white px-2.5 text-xs font-medium text-[#26354B] hover:bg-[#E7ECF1]"
                                                >
                                                    <Download className="h-3.5 w-3.5" /> Unduh
                                                </a>
                                                {canManage && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-rose-600 hover:bg-rose-50"
                                                        onClick={() => setDeleting(d)}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            <Pagination links={documents.links} />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Unggah Dokumen Organisasi">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Judul Dokumen</Label>
                        <Input value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} required />
                        <FieldError message={form.errors.title} />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kategori</Label>
                            <Select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                                    <option key={k} value={k}>
                                        {v}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Tingkat Akses</Label>
                            <Select
                                value={form.data.access_level}
                                onChange={(e) => form.setData('access_level', e.target.value as 'public' | 'internal')}
                            >
                                <option value="internal">Internal Pengurus (Privat)</option>
                                <option value="public">Publik (Tampil di Website)</option>
                            </Select>
                        </div>
                    </div>
                    <div>
                        <Label>Deskripsi (Opsional)</Label>
                        <Textarea value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} />
                    </div>
                    <div>
                        <Label>File Dokumen (PDF/DOCX/XLSX/PPTX/JPG/PNG maks. 25 MB)</Label>
                        <Input
                            type="file"
                            onChange={(e) => form.setData('file', e.target.files?.[0] || null)}
                            required
                        />
                        <FieldError message={form.errors.file} />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Unggah Dokumen
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/dokumen/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Dokumen?"
                description={`Dokumen "${deleting?.title}" akan dihapus permanen dari storage.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

