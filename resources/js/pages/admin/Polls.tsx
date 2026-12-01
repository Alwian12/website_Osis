import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Trash2, Vote, Power, Users } from 'lucide-react';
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
    Textarea,
} from '@/components/ui/primitives';
import { Paginated, SharedPageProps } from '@/types';
import { canManageSecretariat } from '@/lib/permissions';
import { formatDateTime } from '@/lib/utils';

interface AdminPollRow {
    id: number;
    title: string;
    description?: string | null;
    is_active: boolean;
    ends_at?: string | null;
    votes_count: number;
    creator?: { name: string } | null;
    options: Array<{ id: number; label: string; votes_count: number }>;
}

export default function AdminPolls({ polls }: { polls: Paginated<AdminPollRow> }) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);

    const [modalOpen, setModalOpen] = useState(false);
    const [deleting, setDeleting] = useState<AdminPollRow | null>(null);

    const form = useForm({
        title: '',
        description: '',
        ends_at: '',
        is_active: true,
        options: ['', '', ''],
    });

    const updateOption = (idx: number, val: string) => {
        const next = [...form.data.options];
        next[idx] = val;
        form.setData('options', next);
    };

    const addOption = () => {
        if (form.data.options.length >= 8) return;
        form.setData('options', [...form.data.options, '']);
    };

    const removeOption = (idx: number) => {
        if (form.data.options.length <= 2) return;
        form.setData(
            'options',
            form.data.options.filter((_, i) => i !== idx)
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`${portalBase}/polling`, {
            onSuccess: () => {
                form.reset();
                form.setData('options', ['', '', '']);
                setModalOpen(false);
            },
        });
    };

    return (
        <AdminLayout
            title="Polling & Jajak Pendapat Siswa"
            breadcrumb="Polling Siswa"
            actions={
                canManage ? (
                    <Button size="sm" onClick={() => setModalOpen(true)}>
                        <Plus className="h-4 w-4" /> Buat Polling Baru
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Polling Siswa" />

            {polls.data.length === 0 ? (
                <EmptyState
                    title="Belum ada polling siswa"
                    description="Buat jajak pendapat interaktif untuk menjaring suara siswa di halaman /polling."
                />
            ) : (
                <div className="space-y-4">
                    {polls.data.map((poll) => (
                        <Card key={poll.id} className="p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                poll.is_active
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            <Vote className="h-3 w-3" />
                                            {poll.is_active ? 'Aktif' : 'Ditutup'}
                                        </span>
                                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-600">
                                            <Users className="h-3.5 w-3.5" /> {poll.votes_count} suara
                                        </span>
                                        {poll.ends_at && (
                                            <span className="text-slate-400">Batas: {formatDateTime(poll.ends_at)}</span>
                                        )}
                                    </div>
                                    <h3 className="mt-1.5 text-base font-bold text-slate-900">{poll.title}</h3>
                                    {poll.description && (
                                        <p className="mt-0.5 text-xs text-slate-500">{poll.description}</p>
                                    )}
                                </div>

                                {canManage && (
                                    <div className="flex gap-1.5">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => router.patch(`${portalBase}/polling/${poll.id}/toggle`)}
                                        >
                                            <Power className="h-3.5 w-3.5" />
                                            {poll.is_active ? 'Tutup' : 'Buka Lagi'}
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-rose-600 hover:bg-rose-50"
                                            onClick={() => setDeleting(poll)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="mt-3.5 space-y-2">
                                {poll.options.map((opt) => {
                                    const pct = poll.votes_count > 0 ? Math.round((opt.votes_count / poll.votes_count) * 100) : 0;
                                    return (
                                        <div key={opt.id} className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span className="font-semibold text-slate-800">{opt.label}</span>
                                                <span className="font-mono font-bold text-slate-600">
                                                    {pct}% ({opt.votes_count})
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                <div className="h-full rounded-full bg-slate-900" style={{ width: `${pct}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={polls.links} />

            <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Polling Siswa Baru" maxWidth="max-w-xl">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Pertanyaan Polling</Label>
                        <Input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Contoh: Tema Pentas Seni SMKN 1 Air Putih 2026?"
                            required
                        />
                        <FieldError message={form.errors.title} />
                    </div>

                    <div>
                        <Label>Penjelasan Singkat (Opsional)</Label>
                        <Textarea
                            rows={2}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                        />
                    </div>

                    <div>
                        <Label>Batas Waktu Polling (Opsional)</Label>
                        <Input
                            type="datetime-local"
                            value={form.data.ends_at}
                            onChange={(e) => form.setData('ends_at', e.target.value)}
                        />
                    </div>

                    <div>
                        <div className="mb-1.5 flex items-center justify-between">
                            <Label>Opsi Pilihan (minimal 2, maksimal 8)</Label>
                            {form.data.options.length < 8 && (
                                <button
                                    type="button"
                                    onClick={addOption}
                                    className="text-xs font-bold text-slate-700 hover:underline"
                                >
                                    + Tambah Opsi
                                </button>
                            )}
                        </div>
                        <div className="space-y-2">
                            {form.data.options.map((opt, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <Input
                                        value={opt}
                                        onChange={(e) => updateOption(idx, e.target.value)}
                                        placeholder={`Pilihan ${idx + 1}`}
                                        required
                                    />
                                    {form.data.options.length > 2 && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="text-rose-600"
                                            onClick={() => removeOption(idx)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Terbitkan Polling'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`${portalBase}/polling/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Polling?"
                description={`Polling "${deleting?.title}" beserta seluruh suaranya akan dihapus.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

