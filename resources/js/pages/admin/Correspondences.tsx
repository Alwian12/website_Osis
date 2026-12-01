import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Download, Mail, Pencil, Plus, Search, Trash2, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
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
import { formatDate } from '@/lib/utils';

interface LetterItem {
    id: number;
    type: 'incoming' | 'outgoing';
    letter_number: string;
    letter_date: string;
    subject: string;
    sender_or_recipient: string;
    category: string;
    status: string;
    summary?: string | null;
    attachment_path?: string | null;
    original_filename?: string | null;
    period?: { name: string } | null;
    creator?: { name: string } | null;
}

export default function AdminCorrespondences({
    letters,
    periods,
    filters,
    summary,
}: {
    letters: Paginated<LetterItem>;
    periods: Array<{ id: number; name: string }>;
    filters: { type?: string; search?: string };
    summary: { incoming: number; outgoing: number };
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);

    const [search, setSearch] = useState(filters.search || '');
    const [typeFilter, setTypeFilter] = useState(filters.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<LetterItem | null>(null);
    const [deleting, setDeleting] = useState<LetterItem | null>(null);

    const form = useForm<{
        type: 'incoming' | 'outgoing';
        letter_number: string;
        letter_date: string;
        subject: string;
        sender_or_recipient: string;
        category: string;
        status: 'draft' | 'sent' | 'received' | 'archived';
        summary: string;
        period_id: string;
        attachment: File | null;
    }>({
        type: 'outgoing',
        letter_number: '',
        letter_date: new Date().toISOString().slice(0, 10),
        subject: '',
        sender_or_recipient: '',
        category: 'undangan',
        status: 'sent',
        summary: '',
        period_id: periods[0] ? String(periods[0].id) : '',
        attachment: null,
    });

    const openCreate = () => {
        setEditing(null);
        form.setData({
            type: 'outgoing',
            letter_number: '',
            letter_date: new Date().toISOString().slice(0, 10),
            subject: '',
            sender_or_recipient: '',
            category: 'undangan',
            status: 'sent',
            summary: '',
            period_id: periods[0] ? String(periods[0].id) : '',
            attachment: null,
        });
        setModalOpen(true);
    };

    const openEdit = (l: LetterItem) => {
        setEditing(l);
        form.setData({
            type: l.type,
            letter_number: l.letter_number,
            letter_date: l.letter_date ? l.letter_date.slice(0, 10) : new Date().toISOString().slice(0, 10),
            subject: l.subject,
            sender_or_recipient: l.sender_or_recipient,
            category: l.category || 'umum',
            status: (l.status as 'draft' | 'sent' | 'received' | 'archived') || 'sent',
            summary: l.summary || '',
            period_id: periods[0] ? String(periods[0].id) : '',
            attachment: null,
        });
        setModalOpen(true);
    };

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(`${portalBase}/surat`, { search, type: typeFilter }, { preserveState: true });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `${portalBase}/surat/${editing.id}` : `${portalBase}/surat`;
        form.post(url, {
            forceFormData: true,
            onSuccess: () => {
                form.reset('letter_number', 'subject', 'sender_or_recipient', 'summary', 'attachment');
                setEditing(null);
                setModalOpen(false);
            },
        });
    };

    return (
        <AdminLayout
            title="Surat Masuk & Keluar"
            breadcrumb="Persuratan"
            actions={
                canManage ? (
                    <Button size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Catat Surat Baru
                    </Button>
                ) : undefined
            }
        >
            <Head title="Surat Masuk & Keluar" />

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Card className="flex items-center justify-between p-5">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#718096]">Surat Masuk</p>
                        <p className="mt-1 tabular-nums text-2xl font-extrabold text-[#26354B]">{summary.incoming}</p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                        <ArrowDownLeft className="h-5 w-5" />
                    </div>
                </Card>
                <Card className="flex items-center justify-between p-5">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#718096]">Surat Keluar</p>
                        <p className="mt-1 tabular-nums text-2xl font-extrabold text-[#26354B]">{summary.outgoing}</p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DCE3EA] text-[#26354B]">
                        <ArrowUpRight className="h-5 w-5" />
                    </div>
                </Card>
            </div>

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="flex flex-wrap gap-3">
                    <div className="relative min-w-[220px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nomor surat, perihal, atau pengirim/tujuan..."
                            className="pl-9"
                        />
                    </div>
                    <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-44">
                        <option value="">Semua Jenis</option>
                        <option value="incoming">Surat Masuk</option>
                        <option value="outgoing">Surat Keluar</option>
                    </Select>
                    <Button type="submit" variant="secondary">
                        Filter
                    </Button>
                </form>
            </Card>

            {letters.data.length === 0 ? (
                <EmptyState
                    title="Belum ada arsip surat"
                    description="Catat surat masuk dan surat keluar OSIS lengkap dengan nomor surat serta lampiran PDF/foto."
                />
            ) : (
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs uppercase text-[#34465B]">
                                <tr>
                                    <th className="px-4 py-3">Jenis &amp; Nomor</th>
                                    <th className="px-4 py-3">Perihal</th>
                                    <th className="px-4 py-3">Pengirim / Tujuan</th>
                                    <th className="px-4 py-3">Tanggal</th>
                                    <th className="px-4 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {letters.data.map((l) => (
                                    <tr key={l.id} className="hover:bg-[#E7ECF1]/50">
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                    l.type === 'incoming'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-[#DCE3EA] text-[#26354B]'
                                                }`}
                                            >
                                                <Mail className="h-3 w-3" />
                                                {l.type === 'incoming' ? 'Masuk' : 'Keluar'}
                                            </span>
                                            <p className="mt-1 font-mono text-xs font-bold text-[#26354B]">
                                                {l.letter_number}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <p className="font-bold text-[#26354B]">{l.subject}</p>
                                            {l.summary && (
                                                <p className="mt-0.5 line-clamp-1 text-xs text-[#718096]">{l.summary}</p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-[#34465B]">{l.sender_or_recipient}</td>
                                        <td className="px-4 py-3.5 text-xs text-[#718096]">{formatDate(l.letter_date)}</td>
                                        <td className="px-4 py-3.5 text-right">
                                            <div className="inline-flex items-center gap-1.5">
                                                {l.attachment_path && (
                                                    <a
                                                        href={`${portalBase}/surat/${l.id}/unduh`}
                                                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C9D3DE] bg-white px-2.5 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                                                    >
                                                        <Download className="h-3.5 w-3.5" /> Berkas
                                                    </a>
                                                )}
                                                {canManage && (
                                                    <>
                                                        <Button size="sm" variant="outline" onClick={() => openEdit(l)}>
                                                            <Pencil className="h-3.5 w-3.5" /> Edit
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="text-rose-600 hover:bg-rose-50"
                                                            onClick={() => setDeleting(l)}
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </>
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

            <Pagination links={letters.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Data Surat' : 'Catat Surat Masuk / Keluar'}
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Jenis Surat</Label>
                            <Select
                                value={form.data.type}
                                onChange={(e) => {
                                    const val = e.target.value as 'incoming' | 'outgoing';
                                    form.setData({
                                        ...form.data,
                                        type: val,
                                        status: val === 'incoming' ? 'received' : 'sent',
                                    });
                                }}
                            >
                                <option value="outgoing">Surat Keluar</option>
                                <option value="incoming">Surat Masuk</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Tanggal Surat</Label>
                            <Input
                                type="date"
                                value={form.data.letter_date}
                                onChange={(e) => form.setData('letter_date', e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nomor Surat</Label>
                            <Input
                                value={form.data.letter_number}
                                onChange={(e) => form.setData('letter_number', e.target.value)}
                                placeholder="001/OSIS-SMKN1AP/XI/2026"
                                required
                            />
                            <FieldError message={form.errors.letter_number} />
                        </div>
                        <div>
                            <Label>Kategori</Label>
                            <Select value={form.data.category} onChange={(e) => form.setData('category', e.target.value)}>
                                <option value="undangan">Undangan</option>
                                <option value="permohonan">Permohonan / Izin</option>
                                <option value="pemberitahuan">Pemberitahuan</option>
                                <option value="tugas">Surat Tugas / Mandat</option>
                                <option value="umum">Umum</option>
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Perihal / Judul Surat</Label>
                        <Input
                            value={form.data.subject}
                            onChange={(e) => form.setData('subject', e.target.value)}
                            placeholder="Contoh: Undangan Rapat Persiapan Class Meeting"
                            required
                        />
                        <FieldError message={form.errors.subject} />
                    </div>

                    <div>
                        <Label>{form.data.type === 'incoming' ? 'Pengirim Surat' : 'Tujuan / Penerima Surat'}</Label>
                        <Input
                            value={form.data.sender_or_recipient}
                            onChange={(e) => form.setData('sender_or_recipient', e.target.value)}
                            placeholder="Contoh: Kepala SMK Negeri 1 Air Putih / Pembina OSIS"
                            required
                        />
                        <FieldError message={form.errors.sender_or_recipient} />
                    </div>

                    <div>
                        <Label>Ringkasan Isi (Opsional)</Label>
                        <Textarea
                            rows={3}
                            value={form.data.summary}
                            onChange={(e) => form.setData('summary', e.target.value)}
                            placeholder="Catatan singkat isi surat atau disposisi..."
                        />
                    </div>

                    <div>
                        <Label>Lampiran Scan / PDF (Opsional, maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                            onChange={(e) => form.setData('attachment', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.attachment} />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Surat'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/surat/${deleting.id}`, { onSuccess: () => setDeleting(null) });
                }}
                title="Hapus Data Surat?"
                description={`Arsip surat "${deleting?.letter_number}" akan dihapus dari daftar aktif.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

