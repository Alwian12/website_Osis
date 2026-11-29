import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Calendar, ClipboardList, MapPin, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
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
import { formatDate } from '@/lib/utils';

interface MinuteItem {
    id: number;
    title: string;
    meeting_date: string;
    location?: string | null;
    leader_name?: string | null;
    attendees_count: number;
    attendees_list?: string | null;
    agenda: string;
    decisions: string;
    follow_up?: string | null;
    period?: { name: string } | null;
    creator?: { name: string } | null;
}

export default function AdminMeetingMinutes({
    minutes,
    periods,
    filters,
}: {
    minutes: Paginated<MinuteItem>;
    periods: Array<{ id: number; name: string }>;
    filters: { search?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);

    const [search, setSearch] = useState(filters.search || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<MinuteItem | null>(null);
    const [deleting, setDeleting] = useState<MinuteItem | null>(null);

    const form = useForm({
        title: '',
        meeting_date: new Date().toISOString().slice(0, 10),
        location: 'Ruang OSIS SMK Negeri 1 Air Putih',
        leader_name: '',
        attendees_count: 15,
        attendees_list: '',
        agenda: '',
        decisions: '',
        follow_up: '',
        period_id: periods[0] ? String(periods[0].id) : '',
    });

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.setData({
            title: '',
            meeting_date: new Date().toISOString().slice(0, 10),
            location: 'Ruang OSIS SMK Negeri 1 Air Putih',
            leader_name: '',
            attendees_count: 15,
            attendees_list: '',
            agenda: '',
            decisions: '',
            follow_up: '',
            period_id: periods[0] ? String(periods[0].id) : '',
        });
        setModalOpen(true);
    };

    const openEdit = (m: MinuteItem) => {
        setEditing(m);
        form.setData({
            title: m.title,
            meeting_date: m.meeting_date.slice(0, 10),
            location: m.location || '',
            leader_name: m.leader_name || '',
            attendees_count: m.attendees_count,
            attendees_list: m.attendees_list || '',
            agenda: m.agenda,
            decisions: m.decisions,
            follow_up: m.follow_up || '',
            period_id: periods[0] ? String(periods[0].id) : '',
        });
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/notulen/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/admin/notulen', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AdminLayout
            title="Notulen Rapat OSIS"
            breadcrumb="Notulen Rapat"
            actions={
                canManage ? (
                    <Button size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Catat Notulen Rapat
                    </Button>
                ) : undefined
            }
        >
            <Head title="Notulen Rapat OSIS" />

            <Card className="mb-6 p-4">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get('/admin/notulen', { search }, { preserveState: true });
                    }}
                    className="flex gap-3"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari judul rapat, agenda, atau keputusan..."
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Cari
                    </Button>
                </form>
            </Card>

            {minutes.data.length === 0 ? (
                <EmptyState
                    title="Belum ada notulen rapat"
                    description="Dokumentasikan hasil rapat pengurus OSIS, daftar hadir, keputusan, dan tindak lanjutnya di sini."
                />
            ) : (
                <div className="space-y-4">
                    {minutes.data.map((m) => (
                        <Card key={m.id} className="p-6">
                            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE3EA] pb-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#718096]">
                                        <span className="inline-flex items-center gap-1 font-semibold text-[#607D9B]">
                                            <Calendar className="h-3.5 w-3.5" /> {formatDate(m.meeting_date)}
                                        </span>
                                        {m.location && (
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin className="h-3.5 w-3.5" /> {m.location}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1">
                                            <Users className="h-3.5 w-3.5" /> {m.attendees_count} Hadir
                                        </span>
                                    </div>
                                    <h2 className="mt-1.5 text-lg font-extrabold text-[#26354B]">{m.title}</h2>
                                    {m.leader_name && (
                                        <p className="mt-0.5 text-xs text-[#718096]">Pimpinan Rapat: {m.leader_name}</p>
                                    )}
                                </div>
                                {canManage && (
                                    <div className="flex gap-1.5">
                                        <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                                            <Pencil className="h-3.5 w-3.5" /> Edit
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="text-rose-600 hover:bg-rose-50"
                                            onClick={() => setDeleting(m)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                )}
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div className="rounded-xl bg-[#E7ECF1]/70 p-4">
                                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#607D9B]">
                                        <ClipboardList className="h-3.5 w-3.5" /> Agenda Pembahasan
                                    </p>
                                    <p className="mt-2 whitespace-pre-line text-sm text-[#34465B]">{m.agenda}</p>
                                </div>
                                <div className="rounded-xl border-l-4 border-[#B5A58A] bg-white p-4">
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#26354B]">
                                        Keputusan &amp; Hasil Rapat
                                    </p>
                                    <p className="mt-2 whitespace-pre-line text-sm text-[#34465B]">{m.decisions}</p>
                                </div>
                            </div>

                            {m.follow_up && (
                                <p className="mt-3 text-xs text-[#34465B]">
                                    <strong className="text-[#26354B]">Tindak Lanjut:</strong> {m.follow_up}
                                </p>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            <Pagination links={minutes.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Notulen Rapat' : 'Catat Notulen Rapat OSIS'}
                maxWidth="max-w-2xl"
            >
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <Label>Judul / Tema Rapat</Label>
                        <Input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Contoh: Rapat Koordinasi Persiapan Class Meeting 2026"
                            required
                        />
                        <FieldError message={form.errors.title} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <Label>Tanggal Rapat</Label>
                            <Input
                                type="date"
                                value={form.data.meeting_date}
                                onChange={(e) => form.setData('meeting_date', e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <Label>Pimpinan Rapat</Label>
                            <Input
                                value={form.data.leader_name}
                                onChange={(e) => form.setData('leader_name', e.target.value)}
                                placeholder="Rafa Aulia Lesmana"
                            />
                        </div>
                        <div>
                            <Label>Jumlah Hadir</Label>
                            <Input
                                type="number"
                                min={0}
                                value={form.data.attendees_count}
                                onChange={(e) => form.setData('attendees_count', Number(e.target.value))}
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Lokasi Rapat</Label>
                        <Input
                            value={form.data.location}
                            onChange={(e) => form.setData('location', e.target.value)}
                            placeholder="Ruang OSIS / Aula SMK Negeri 1 Air Putih"
                        />
                    </div>

                    <div>
                        <Label>Agenda Pembahasan</Label>
                        <Textarea
                            rows={3}
                            value={form.data.agenda}
                            onChange={(e) => form.setData('agenda', e.target.value)}
                            placeholder="1. Pembagian panitia&#10;2. Jadwal pendaftaran kelas..."
                            required
                        />
                        <FieldError message={form.errors.agenda} />
                    </div>

                    <div>
                        <Label>Keputusan &amp; Hasil Rapat</Label>
                        <Textarea
                            rows={4}
                            value={form.data.decisions}
                            onChange={(e) => form.setData('decisions', e.target.value)}
                            placeholder="Tuliskan poin-poin keputusan rapat..."
                            required
                        />
                        <FieldError message={form.errors.decisions} />
                    </div>

                    <div>
                        <Label>Tindak Lanjut / PIC (Opsional)</Label>
                        <Textarea
                            rows={2}
                            value={form.data.follow_up}
                            onChange={(e) => form.setData('follow_up', e.target.value)}
                            placeholder="Contoh: Sekbid 6 menyiapkan poster lomba paling lambat Jumat."
                        />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : 'Simpan Notulen'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/notulen/${deleting.id}`, { onSuccess: () => setDeleting(null) });
                }}
                title="Hapus Notulen Rapat?"
                description={`Notulen "${deleting?.title}" akan dihapus dari daftar aktif.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

