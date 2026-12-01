import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    Pencil,
    Trash2,
    CheckCircle2,
    AlertCircle,
    Settings2,
    RotateCcw,
    Users,
    Copy,
    Download,
    Printer,
} from 'lucide-react';
import { toast } from 'sonner';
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
    Select,
    Textarea,
} from '@/components/ui/primitives';
import { SchoolClassItem, SharedPageProps } from '@/types';

interface MatrixEntry {
    id: number;
    registration_number: string;
    full_name: string;
    team_name?: string | null;
    members?: string | null;
    verification_status: string;
    public_visibility: boolean;
}

interface MatrixCell {
    count: number;
    max: number;
    status: 'empty' | 'partial' | 'full';
    entries: MatrixEntry[];
}

interface MatrixRow {
    id: number;
    name: string;
    grade: string;
    major?: string | null;
    registered_competitions_count: number;
    total_competitions: number;
    cells: Record<number, MatrixCell>;
}

interface MatrixCompetition {
    id: number;
    name: string;
    competition_type: 'individual' | 'team';
    quota: number;
    max_entries_per_class: number;
    event?: { id: number; name: string } | null;
}

export default function AdminClassMatrix({
    rows,
    competitions,
    allCompetitions,
    allClasses,
    majors,
    summary,
    filters,
}: {
    rows: MatrixRow[];
    competitions: MatrixCompetition[];
    allCompetitions: Array<{ id: number; name: string; competition_type: string; max_entries_per_class: number }>;
    allClasses: SchoolClassItem[];
    majors: string[];
    summary: { total_classes: number; registered_classes: number; unregistered_classes: number };
    filters: { grade?: string; major?: string; status?: string; competition_id?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);
    const [grade, setGrade] = useState(filters.grade || '');
    const [major, setMajor] = useState(filters.major || '');
    const [status, setStatus] = useState(filters.status || '');
    const [competitionId, setCompetitionId] = useState(filters.competition_id || '');

    const [quickModal, setQuickModal] = useState<{
        cls: MatrixRow;
        comp: MatrixCompetition;
        cell: MatrixCell;
    } | null>(null);

    const [editEntryModal, setEditEntryModal] = useState<{
        entry: MatrixEntry;
        cls: MatrixRow;
        comp: MatrixCompetition;
    } | null>(null);

    const [deletingEntry, setDeletingEntry] = useState<MatrixEntry | null>(null);
    const [masterModalOpen, setMasterModalOpen] = useState(false);
    const [editingClass, setEditingClass] = useState<SchoolClassItem | null>(null);
    const [deletingClass, setDeletingClass] = useState<SchoolClassItem | null>(null);

    const quickForm = useForm<{
        competition_id: number | '';
        school_class_id: number | '';
        auto_publish: boolean;
        entries: Array<{ full_name: string; team_name: string; members: string }>;
    }>({
        competition_id: '',
        school_class_id: '',
        auto_publish: true,
        entries: [{ full_name: '', team_name: '', members: '' }],
    });

    const editEntryForm = useForm({
        competition_id: '' as number | string,
        school_class_id: '' as number | string,
        full_name: '',
        class: '',
        team_name: '',
        members: '',
        verification_status: 'accepted',
        public_visibility: true,
        notes: '',
    });

    const classForm = useForm({
        name: '',
        grade: 'X' as 'X' | 'XI' | 'XII',
        major: 'RPL',
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/per-kelas',
            { grade, major, status, competition_id: competitionId },
            { preserveState: true, replace: true }
        );
    };

    const resetFilter = () => {
        setGrade('');
        setMajor('');
        setStatus('');
        setCompetitionId('');
        router.get('/admin/per-kelas', {}, { preserveState: true, replace: true });
    };

    const copyWhatsAppReminder = async () => {
        const unregistered = rows.filter((r) => r.registered_competitions_count === 0);
        const partial = rows.filter(
            (r) => r.registered_competitions_count > 0 && r.registered_competitions_count < r.total_competitions
        );

        const lines: string[] = [
            '*[PENGINGAT PENDAFTARAN LOMBA — OSIS SMKN 1 AIR PUTIH]*',
            '',
        ];

        if (unregistered.length > 0) {
            lines.push('*Kelas yang BELUM mendaftar sama sekali:*');
            unregistered.forEach((r, i) => lines.push(`${i + 1}. ${r.name}`));
            lines.push('');
        }

        if (partial.length > 0) {
            lines.push('*Kelas yang belum melengkapi seluruh cabang lomba:*');
            partial.forEach((r) => {
                const missingComps = competitions
                    .filter((c) => (r.cells[c.id]?.count ?? 0) === 0)
                    .map((c) => c.name);
                if (missingComps.length > 0) {
                    lines.push(`• ${r.name} (belum: ${missingComps.join(', ')})`);
                }
            });
            lines.push('');
        }

        if (unregistered.length === 0 && partial.length === 0) {
            lines.push('Seluruh kelas sudah terdaftar lengkap pada semua cabang lomba! Terima kasih.');
        } else {
            lines.push('Mohon kepada Ketua Kelas segera menyerahkan data perwakilan/tim ke Sekretaris OSIS sebelum pendaftaran ditutup.');
        }

        const text = lines.join('\n');
        try {
            await navigator.clipboard.writeText(text);
            toast.success('Pesan pengingat WA berhasil disalin! Tinggal paste ke grup Ketua Kelas.');
        } catch {
            toast.error('Gagal menyalin otomatis. Coba izinkan akses clipboard di browser.');
        }
    };

    const openQuickModal = (cls: MatrixRow, comp: MatrixCompetition, cell: MatrixCell) => {
        setQuickModal({ cls, comp, cell });
        const nextNum = cell.count + 1;
        quickForm.setData({
            competition_id: comp.id,
            school_class_id: cls.id,
            auto_publish: true,
            entries: [
                {
                    full_name: '',
                    team_name: comp.competition_type === 'team' ? `${cls.name} Tim ${nextNum}` : '',
                    members: '',
                },
            ],
        });
        quickForm.clearErrors();
    };

    const openEditEntry = (entry: MatrixEntry, cls: MatrixRow, comp: MatrixCompetition) => {
        setEditEntryModal({ entry, cls, comp });
        editEntryForm.setData({
            competition_id: comp.id,
            school_class_id: cls.id,
            full_name: entry.full_name,
            class: cls.name,
            team_name: entry.team_name || '',
            members: entry.members || '',
            verification_status: entry.verification_status,
            public_visibility: entry.public_visibility,
            notes: '',
        });
        editEntryForm.clearErrors();
    };

    const submitEditEntry = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editEntryModal) return;
        editEntryForm.put(`/admin/peserta/${editEntryModal.entry.id}`, {
            onSuccess: () => setEditEntryModal(null),
        });
    };

    const addSecondEntry = () => {
        if (!quickModal) return;
        const remaining = quickModal.cell.max - quickModal.cell.count;
        if (quickForm.data.entries.length >= remaining) return;
        const nextNum = quickModal.cell.count + quickForm.data.entries.length + 1;
        quickForm.setData('entries', [
            ...quickForm.data.entries,
            {
                full_name: '',
                team_name: quickModal.comp.competition_type === 'team' ? `${quickModal.cls.name} Tim ${nextNum}` : '',
                members: '',
            },
        ]);
    };

    const removeEntry = (idx: number) => {
        quickForm.setData(
            'entries',
            quickForm.data.entries.filter((_, i) => i !== idx)
        );
    };

    const updateEntry = (idx: number, field: 'full_name' | 'team_name' | 'members', value: string) => {
        const next = [...quickForm.data.entries];
        next[idx] = { ...next[idx], [field]: value };
        quickForm.setData('entries', next);
    };

    const submitQuick = (e: React.FormEvent) => {
        e.preventDefault();
        quickForm.post('/admin/per-kelas/daftar', {
            onSuccess: () => setQuickModal(null),
        });
    };

    const startEditClass = (cls: SchoolClassItem) => {
        setEditingClass(cls);
        classForm.setData({
            name: cls.name,
            grade: cls.grade,
            major: cls.major || '',
        });
        classForm.clearErrors();
    };

    const cancelEditClass = () => {
        setEditingClass(null);
        classForm.setData({ name: '', grade: 'X', major: 'RPL' });
        classForm.clearErrors();
    };

    const submitClass = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingClass) {
            classForm.put(`/admin/per-kelas/master/${editingClass.id}`, {
                onSuccess: () => cancelEditClass(),
            });
        } else {
            classForm.post('/admin/per-kelas/master', {
                onSuccess: () => classForm.reset('name'),
            });
        }
    };

    const hasFilters = Boolean(filters.grade || filters.major || filters.status || filters.competition_id);

    return (
        <AdminLayout
            title="Monitoring Pendaftaran Per Kelas"
            breadcrumb="Per Kelas"
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={copyWhatsAppReminder}>
                        <Copy className="h-3.5 w-3.5" /> Salin Pengingat WA
                    </Button>
                    <a
                        href={`${portalBase}/per-kelas/ekspor`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9D3DE] bg-white px-3 text-xs font-medium text-[#26354B] hover:bg-[#E7ECF1]"
                    >
                        <Download className="h-3.5 w-3.5" /> Excel
                    </a>
                    <Button size="sm" variant="outline" onClick={() => window.print()}>
                        <Printer className="h-3.5 w-3.5" /> Cetak
                    </Button>
                    {canManage && (
                        <Button size="sm" onClick={() => setMasterModalOpen(true)}>
                            <Settings2 className="h-3.5 w-3.5" /> Master Kelas ({allClasses.length})
                        </Button>
                    )}
                </div>
            }
        >
            <Head title="Monitoring Per Kelas" />

            {/* Summary KPIs */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Card className="p-4">
                    <p className="text-xs font-medium text-[#718096]">Total Kelas Aktif</p>
                    <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-[#26354B]">
                        {summary.total_classes}
                    </p>
                </Card>
                <Card className="border-emerald-200/80 bg-emerald-50/40 p-4">
                    <p className="text-xs font-medium text-emerald-800">Kelas Sudah Mendaftar</p>
                    <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-emerald-700">
                        {summary.registered_classes}
                    </p>
                </Card>
                <Card className="border-rose-200/80 bg-rose-50/40 p-4">
                    <p className="text-xs font-medium text-rose-800">Kelas Belum Daftar Sama Sekali</p>
                    <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-rose-700">
                        {summary.unregistered_classes}
                    </p>
                </Card>
            </div>

            {/* Filter Bar */}
            <Card className="mb-6 p-4 print:hidden">
                <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <Select value={grade} onChange={(e) => setGrade(e.target.value)} className="sm:col-span-2">
                        <option value="">Semua Tingkat</option>
                        <option value="X">Kelas X</option>
                        <option value="XI">Kelas XI</option>
                        <option value="XII">Kelas XII</option>
                    </Select>
                    <Select value={major} onChange={(e) => setMajor(e.target.value)} className="sm:col-span-2">
                        <option value="">Semua Jurusan</option>
                        {majors.map((m) => (
                            <option key={m} value={m}>
                                {m}
                            </option>
                        ))}
                    </Select>
                    <Select value={competitionId} onChange={(e) => setCompetitionId(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Cabang Lomba</option>
                        {allCompetitions.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </Select>
                    <Select value={status} onChange={(e) => setStatus(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Status Kelas</option>
                        <option value="unregistered">Belum Daftar Sama Sekali</option>
                        <option value="incomplete">Belum Lengkap Semua Lomba</option>
                        <option value="registered">Sudah Mendaftar</option>
                    </Select>
                    <div className="flex gap-2 sm:col-span-2">
                        <Button type="submit" variant="outline" className="flex-1">
                            Filter
                        </Button>
                        {hasFilters && (
                            <Button variant="ghost" onClick={resetFilter} title="Reset">
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                </form>
            </Card>

            {/* Matrix Table */}
            {rows.length === 0 ? (
                <EmptyState
                    title="Tidak ada kelas yang cocok"
                    description="Ubah filter tingkat/jurusan atau tambahkan kelas baru di Master Kelas."
                    action={
                        canManage ? (
                            <Button onClick={() => setMasterModalOpen(true)}>
                                <Plus className="h-4 w-4" /> Kelola Master Kelas
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <Card className="overflow-hidden">
                    <div className="border-b border-[#DCE3EA] bg-[#E7ECF1] px-5 py-3 text-xs text-[#34465B] print:hidden">
                        {canManage ? (
                            <>
                                Klik <strong>+ Input</strong> untuk mendaftarkan 1–2 tim sekaligus, atau klik kartu tim yang sudah terisi untuk langsung <strong>Edit / Hapus</strong>.
                            </>
                        ) : (
                            <>Mode Pengawasan Ketua OSIS — pantau kelas yang sudah atau belum mendaftar di setiap cabang lomba.</>
                        )}
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#F7F8FA] text-xs font-semibold uppercase tracking-wide text-[#718096]">
                                <tr>
                                    <th className="sticky left-0 z-10 bg-[#F7F8FA] px-5 py-3.5">Kelas</th>
                                    {competitions.map((comp) => (
                                        <th key={comp.id} className="min-w-[180px] px-4 py-3.5">
                                            <p className="font-bold text-[#26354B]">{comp.name}</p>
                                            <p className="mt-0.5 text-[10px] font-medium normal-case text-[#718096]">
                                                Maks. {comp.max_entries_per_class}{' '}
                                                {comp.competition_type === 'team' ? 'tim' : 'perwakilan'}/kelas
                                            </p>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {rows.map((row) => (
                                    <tr key={row.id} className="hover:bg-[#F7F8FA]">
                                        <td className="sticky left-0 z-10 whitespace-nowrap border-r border-[#DCE3EA] bg-white px-5 py-3.5">
                                            <p className="font-bold text-[#26354B]">{row.name}</p>
                                            <p className="text-[11px] text-[#718096]">
                                                {row.registered_competitions_count}/{row.total_competitions} lomba
                                            </p>
                                        </td>
                                        {competitions.map((comp) => {
                                            const cell = row.cells[comp.id];
                                            return (
                                                <td key={comp.id} className="px-4 py-3 align-top">
                                                    {cell.status === 'empty' ? (
                                                        canManage ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => openQuickModal(row, comp, cell)}
                                                                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-rose-300 bg-rose-50/50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:border-sage-400 hover:bg-sage-50 hover:text-sage-800"
                                                            >
                                                                <AlertCircle className="h-3.5 w-3.5" />
                                                                Belum • + Input
                                                            </button>
                                                        ) : (
                                                            <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-50/70 px-3 py-2 text-xs font-medium text-rose-700">
                                                                <AlertCircle className="h-3.5 w-3.5" />
                                                                Belum Daftar
                                                            </span>
                                                        )
                                                    ) : (
                                                        <div className="space-y-1.5">
                                                            {cell.entries.map((e) =>
                                                                canManage ? (
                                                                    <button
                                                                        key={e.id}
                                                                        type="button"
                                                                        onClick={() => openEditEntry(e, row, comp)}
                                                                        className="group block w-full rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-2.5 py-1.5 text-left text-xs transition hover:border-sage-400 hover:bg-emerald-50"
                                                                        title="Klik untuk edit atau hapus"
                                                                    >
                                                                        <div className="flex items-center justify-between gap-1">
                                                                            <p className="truncate font-semibold text-emerald-950">
                                                                                {e.team_name || e.full_name}
                                                                            </p>
                                                                            <Pencil className="h-3 w-3 shrink-0 text-emerald-700 opacity-0 transition group-hover:opacity-100" />
                                                                        </div>
                                                                        {e.team_name && (
                                                                            <p className="truncate text-[11px] text-emerald-800/80">
                                                                                PJ: {e.full_name}
                                                                            </p>
                                                                        )}
                                                                    </button>
                                                                ) : (
                                                                    <div
                                                                        key={e.id}
                                                                        className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 px-2.5 py-1.5 text-xs"
                                                                    >
                                                                        <p className="truncate font-semibold text-emerald-950">
                                                                            {e.team_name || e.full_name}
                                                                        </p>
                                                                        {e.team_name && (
                                                                            <p className="truncate text-[11px] text-emerald-800/80">
                                                                                PJ: {e.full_name}
                                                                            </p>
                                                                        )}
                                                                    </div>
                                                                )
                                                            )}
                                                            {cell.status === 'partial' ? (
                                                                canManage ? (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openQuickModal(row, comp, cell)}
                                                                        className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-sage-300 bg-white px-2 py-1 text-[11px] font-semibold text-sage-700 hover:bg-sage-50"
                                                                    >
                                                                        <Plus className="h-3 w-3" /> Tambah ({cell.count}/{cell.max})
                                                                    </button>
                                                                ) : (
                                                                    <span className="inline-flex text-[11px] font-medium text-amber-700">
                                                                        Terisi {cell.count}/{cell.max}
                                                                    </span>
                                                                )
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                                                    <CheckCircle2 className="h-3 w-3" /> Lengkap ({cell.count}/{cell.max})
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {/* Quick Register Modal */}
            <Modal
                open={Boolean(quickModal)}
                onClose={() => setQuickModal(null)}
                title={quickModal ? `Input Cepat — ${quickModal.cls.name}` : 'Input Cepat'}
                description={
                    quickModal
                        ? `Cabang Lomba: ${quickModal.comp.name} (Terisi ${quickModal.cell.count}/${quickModal.cell.max})`
                        : ''
                }
                maxWidth="max-w-2xl"
            >
                {quickModal && (
                    <form onSubmit={submitQuick} className="space-y-4">
                        <FieldError message={quickForm.errors.entries} />

                        {quickForm.data.entries.map((entry, idx) => (
                            <div
                                key={idx}
                                className="space-y-3 rounded-2xl border border-[#CFD8E2] bg-[#F7F8FA] p-4"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sage-800">
                                        <Users className="h-3.5 w-3.5" />
                                        {quickModal.comp.competition_type === 'team'
                                            ? `Tim #${quickModal.cell.count + idx + 1}`
                                            : `Perwakilan #${quickModal.cell.count + idx + 1}`}
                                    </span>
                                    {idx > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => removeEntry(idx)}
                                            className="text-xs font-semibold text-rose-600 hover:underline"
                                        >
                                            Hapus baris ini
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <Label>
                                            {quickModal.comp.competition_type === 'team'
                                                ? 'Nama Kapten / Perwakilan'
                                                : 'Nama Lengkap Peserta'}
                                        </Label>
                                        <Input
                                            value={entry.full_name}
                                            onChange={(e) => updateEntry(idx, 'full_name', e.target.value)}
                                            placeholder="Contoh: Andi Saputra"
                                            required
                                        />
                                    </div>
                                    {quickModal.comp.competition_type === 'team' && (
                                        <div>
                                            <Label>Nama Tim</Label>
                                            <Input
                                                value={entry.team_name}
                                                onChange={(e) => updateEntry(idx, 'team_name', e.target.value)}
                                                placeholder={`${quickModal.cls.name} Tim ${quickModal.cell.count + idx + 1}`}
                                            />
                                        </div>
                                    )}
                                </div>

                                {quickModal.comp.competition_type === 'team' && (
                                    <div>
                                        <Label>Daftar Anggota Tim (Opsional, pisahkan koma)</Label>
                                        <Textarea
                                            className="min-h-[64px]"
                                            value={entry.members}
                                            onChange={(e) => updateEntry(idx, 'members', e.target.value)}
                                            placeholder="Contoh: Andi, Bima, Candra, Daffa, Eka"
                                        />
                                    </div>
                                )}
                            </div>
                        ))}

                        {quickModal.cell.count + quickForm.data.entries.length < quickModal.cell.max && (
                            <Button type="button" variant="secondary" size="sm" onClick={addSecondEntry}>
                                <Plus className="h-3.5 w-3.5" /> Tambah Tim / Perwakilan ke-
                                {quickModal.cell.count + quickForm.data.entries.length + 1} Sekaligus
                            </Button>
                        )}

                        <label className="flex items-center gap-2 text-sm text-[#34465B]">
                            <input
                                type="checkbox"
                                checked={quickForm.data.auto_publish}
                                onChange={(e) => quickForm.setData('auto_publish', e.target.checked)}
                                className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                            />
                            Langsung tandai <strong>Diterima & Tampil Publik</strong>
                        </label>

                        <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                            <Button variant="outline" onClick={() => setQuickModal(null)}>
                                Batal
                            </Button>
                            <Button type="submit" disabled={quickForm.processing}>
                                {quickForm.processing
                                    ? 'Menyimpan...'
                                    : `Simpan (${quickForm.data.entries.length} ${
                                          quickModal.comp.competition_type === 'team' ? 'Tim' : 'Peserta'
                                      })`}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Inline Edit / Delete Team Entry Modal */}
            <Modal
                open={Boolean(editEntryModal)}
                onClose={() => setEditEntryModal(null)}
                title={editEntryModal ? `Edit Pendaftaran — ${editEntryModal.cls.name}` : 'Edit'}
                description={editEntryModal ? `${editEntryModal.comp.name} (${editEntryModal.entry.registration_number})` : ''}
            >
                {editEntryModal && (
                    <form onSubmit={submitEditEntry} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <Label>
                                    {editEntryModal.comp.competition_type === 'team'
                                        ? 'Nama Kapten / Perwakilan'
                                        : 'Nama Lengkap Peserta'}
                                </Label>
                                <Input
                                    value={editEntryForm.data.full_name}
                                    onChange={(e) => editEntryForm.setData('full_name', e.target.value)}
                                    required
                                />
                                <FieldError message={editEntryForm.errors.full_name} />
                            </div>
                            {editEntryModal.comp.competition_type === 'team' && (
                                <div>
                                    <Label>Nama Tim</Label>
                                    <Input
                                        value={editEntryForm.data.team_name}
                                        onChange={(e) => editEntryForm.setData('team_name', e.target.value)}
                                    />
                                    <FieldError message={editEntryForm.errors.team_name} />
                                </div>
                            )}
                        </div>

                        {editEntryModal.comp.competition_type === 'team' && (
                            <div>
                                <Label>Daftar Anggota Tim</Label>
                                <Textarea
                                    className="min-h-[72px]"
                                    value={editEntryForm.data.members}
                                    onChange={(e) => editEntryForm.setData('members', e.target.value)}
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Status Verifikasi</Label>
                                <Select
                                    value={editEntryForm.data.verification_status}
                                    onChange={(e) =>
                                        editEntryForm.setData({
                                            ...editEntryForm.data,
                                            verification_status: e.target.value,
                                            public_visibility:
                                                e.target.value === 'accepted' ? editEntryForm.data.public_visibility : false,
                                        })
                                    }
                                >
                                    <option value="pending_verification">Menunggu Verifikasi</option>
                                    <option value="under_review">Sedang Diperiksa</option>
                                    <option value="needs_revision">Perlu Revisi</option>
                                    <option value="accepted">Diterima</option>
                                    <option value="rejected">Ditolak</option>
                                </Select>
                            </div>
                            <div className="flex items-end pb-2">
                                <label className="flex items-center gap-2 text-sm text-[#34465B]">
                                    <input
                                        type="checkbox"
                                        checked={editEntryForm.data.public_visibility}
                                        disabled={editEntryForm.data.verification_status !== 'accepted'}
                                        onChange={(e) => editEntryForm.setData('public_visibility', e.target.checked)}
                                        className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600 disabled:opacity-40"
                                    />
                                    Tampil di Daftar Publik
                                </label>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-[#DCE3EA] pt-4">
                            <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                    const entry = editEntryModal.entry;
                                    setEditEntryModal(null);
                                    setDeletingEntry(entry);
                                }}
                            >
                                <Trash2 className="h-3.5 w-3.5" /> Hapus Entri
                            </Button>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={() => setEditEntryModal(null)}>
                                    Batal
                                </Button>
                                <Button type="submit" disabled={editEntryForm.processing}>
                                    Simpan Perubahan
                                </Button>
                            </div>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Master Kelas Modal */}
            <Modal
                open={masterModalOpen}
                onClose={() => {
                    setMasterModalOpen(false);
                    cancelEditClass();
                }}
                title="Master Daftar Kelas SMK"
                description="Tambah, edit nama/tingkat/jurusan, atau hapus kelas agar monitoring selalu akurat."
                maxWidth="max-w-2xl"
            >
                <form
                    onSubmit={submitClass}
                    className={`mb-5 rounded-2xl p-4 ${
                        editingClass ? 'border border-sage-300 bg-sage-50/70' : 'bg-[#E7ECF1]'
                    }`}
                >
                    {editingClass && (
                        <div className="mb-3 flex items-center justify-between text-xs">
                            <span className="font-bold text-sage-900">
                                Sedang mengedit kelas: {editingClass.name}
                            </span>
                            <button
                                type="button"
                                onClick={cancelEditClass}
                                className="font-semibold text-[#34465B] hover:text-[#26354B] hover:underline"
                            >
                                Batal Edit
                            </button>
                        </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                            <Label>Nama Kelas</Label>
                            <Input
                                value={classForm.data.name}
                                onChange={(e) => classForm.setData('name', e.target.value)}
                                placeholder="Contoh: X DKV 1"
                                required
                            />
                            <FieldError message={classForm.errors.name} />
                        </div>
                        <div className="sm:col-span-2">
                            <Label>Tingkat</Label>
                            <Select
                                value={classForm.data.grade}
                                onChange={(e) => classForm.setData('grade', e.target.value as 'X' | 'XI' | 'XII')}
                            >
                                <option value="X">X</option>
                                <option value="XI">XI</option>
                                <option value="XII">XII</option>
                            </Select>
                        </div>
                        <div className="sm:col-span-3">
                            <Label>Jurusan</Label>
                            <Input
                                value={classForm.data.major}
                                onChange={(e) => classForm.setData('major', e.target.value)}
                                placeholder="RPL / TKJ / DKV"
                            />
                        </div>
                        <div className="flex items-end sm:col-span-2">
                            <Button type="submit" className="w-full" disabled={classForm.processing}>
                                {editingClass ? 'Simpan' : 'Tambah'}
                            </Button>
                        </div>
                    </div>
                </form>

                <div className="max-h-72 divide-y divide-[#DCE3EA] overflow-y-auto rounded-xl border border-[#DCE3EA]">
                    {allClasses.map((cls) => (
                        <div
                            key={cls.id}
                            className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                                editingClass?.id === cls.id ? 'bg-sage-50/70' : ''
                            }`}
                        >
                            <div>
                                <span className="font-semibold text-[#26354B]">{cls.name}</span>
                                <span className="ml-2 text-xs text-[#718096]">
                                    Tingkat {cls.grade} {cls.major ? `• ${cls.major}` : ''}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => startEditClass(cls)}
                                    title="Edit Kelas"
                                >
                                    <Pencil className="h-3.5 w-3.5" /> Edit
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-rose-600 hover:bg-rose-50"
                                    onClick={() => setDeletingClass(cls)}
                                    title="Hapus Kelas"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </Modal>

            <ConfirmDialog
                open={Boolean(deletingEntry)}
                onClose={() => setDeletingEntry(null)}
                onConfirm={() => {
                    if (!deletingEntry) return;
                    router.delete(`/admin/peserta/${deletingEntry.id}`, {
                        onFinish: () => setDeletingEntry(null),
                    });
                }}
                title="Hapus Tim / Peserta Ini?"
                description={`Pendaftaran "${deletingEntry?.team_name || deletingEntry?.full_name}" akan dihapus dari cabang lomba ini.`}
                confirmLabel="Ya, Hapus"
            />

            <ConfirmDialog
                open={Boolean(deletingClass)}
                onClose={() => setDeletingClass(null)}
                onConfirm={() => {
                    if (!deletingClass) return;
                    router.delete(`/admin/per-kelas/master/${deletingClass.id}`, {
                        onFinish: () => setDeletingClass(null),
                    });
                }}
                title="Hapus Kelas dari Master?"
                description={`Kelas "${deletingClass?.name}" akan dihapus dari daftar monitoring per kelas.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}
