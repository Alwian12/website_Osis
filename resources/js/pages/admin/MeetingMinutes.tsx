import React, { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Calendar,
    ClipboardList,
    MapPin,
    Pencil,
    Plus,
    Search,
    Trash2,
    Users,
    UserCheck,
    Printer,
    MessageSquareQuote,
    BarChart3,
} from 'lucide-react';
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
import { formatDate } from '@/lib/utils';

interface AttendanceRecord {
    id: number;
    meeting_minute_id: number;
    officer_profile_id: number;
    status: 'hadir' | 'izin' | 'sakit' | 'alfa';
    note?: string | null;
}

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
    pembina_status?: 'approved' | 'revision' | 'noted' | null;
    pembina_note?: string | null;
    pembina_reviewer?: { id: number; name: string } | null;
    period?: { name: string } | null;
    creator?: { name: string } | null;
    attendances?: AttendanceRecord[];
}

interface OfficerOption {
    id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    division_name: string;
}

interface AttendanceSummaryRow {
    officer_profile_id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    division_name: string;
    total: number;
    hadir: number;
    izin: number;
    sakit: number;
    alfa: number;
    rate: number | null;
}

const PEMBINA_STATUS_LABELS: Record<string, { label: string; style: string }> = {
    approved: { label: 'Disetujui Pembina', style: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
    revision: { label: 'Arahan Revisi Pembina', style: 'border-amber-200 bg-amber-50 text-amber-800' },
    noted: { label: 'Catatan Pembina', style: 'border-sky-200 bg-sky-50 text-sky-800' },
};

export default function AdminMeetingMinutes({
    minutes,
    periods,
    officers,
    attendanceSummary,
    filters,
}: {
    minutes: Paginated<MinuteItem>;
    periods: Array<{ id: number; name: string }>;
    officers: OfficerOption[];
    attendanceSummary: AttendanceSummaryRow[];
    filters: { search?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = canManageSecretariat(props.auth?.admin);
    const canPembinaReview = hasPermission(props.auth?.admin, 'pembina.review');

    const [activeTab, setActiveTab] = useState<'minutes' | 'attendance'>('minutes');
    const [search, setSearch] = useState(filters.search || '');
    const [rekapSearch, setRekapSearch] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<MinuteItem | null>(null);
    const [deleting, setDeleting] = useState<MinuteItem | null>(null);

    // Attendance modal state
    const [attendanceMinute, setAttendanceMinute] = useState<MinuteItem | null>(null);
    const [attendanceSearch, setAttendanceSearch] = useState('');
    const [attendanceDraft, setAttendanceDraft] = useState<
        Array<{ officer_profile_id: number; status: 'hadir' | 'izin' | 'sakit' | 'alfa'; note: string }>
    >([]);
    const [savingAttendance, setSavingAttendance] = useState(false);

    // Pembina disposition modal state
    const [reviewingMinute, setReviewingMinute] = useState<MinuteItem | null>(null);
    const reviewForm = useForm({
        pembina_status: 'approved' as 'approved' | 'revision' | 'noted',
        pembina_note: '',
    });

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

    const openAttendance = (m: MinuteItem) => {
        const existingMap = new Map<number, AttendanceRecord>();
        (m.attendances || []).forEach((a) => existingMap.set(a.officer_profile_id, a));

        setAttendanceDraft(
            officers.map((o) => {
                const ex = existingMap.get(o.id);
                return {
                    officer_profile_id: o.id,
                    status: ex?.status || 'hadir',
                    note: ex?.note || '',
                };
            })
        );
        setAttendanceSearch('');
        setAttendanceMinute(m);
    };

    const updateAttendanceRow = (
        officerId: number,
        patch: Partial<{ status: 'hadir' | 'izin' | 'sakit' | 'alfa'; note: string }>
    ) => {
        setAttendanceDraft((prev) =>
            prev.map((row) => (row.officer_profile_id === officerId ? { ...row, ...patch } : row))
        );
    };

    const submitAttendance = () => {
        if (!attendanceMinute) return;
        setSavingAttendance(true);
        router.post(
            `${portalBase}/notulen/${attendanceMinute.id}/absensi`,
            { items: attendanceDraft },
            {
                onSuccess: () => setAttendanceMinute(null),
                onFinish: () => setSavingAttendance(false),
            }
        );
    };

    const openReview = (m: MinuteItem) => {
        setReviewingMinute(m);
        reviewForm.setData({
            pembina_status: m.pembina_status || 'approved',
            pembina_note: m.pembina_note || '',
        });
    };

    const submitReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reviewingMinute) return;
        reviewForm.patch(`${portalBase}/notulen/${reviewingMinute.id}/disposisi`, {
            onSuccess: () => setReviewingMinute(null),
        });
    };

    const printMinute = (m: MinuteItem) => {
        const escapeHtml = (s?: string | null) =>
            (s || '-')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\n/g, '<br/>');

        const attMap = new Map<number, AttendanceRecord>();
        (m.attendances || []).forEach((a) => attMap.set(a.officer_profile_id, a));
        const attRows = officers
            .filter((o) => attMap.has(o.id))
            .map((o, idx) => {
                const rec = attMap.get(o.id)!;
                return `<tr><td>${idx + 1}</td><td>${escapeHtml(o.full_name)}</td><td>${escapeHtml(o.position_title)}</td><td style="text-transform:uppercase;font-weight:bold;">${escapeHtml(rec.status)}</td><td>${escapeHtml(rec.note || '-')}</td></tr>`;
            })
            .join('');

        const win = window.open('', '_blank', 'width=880,height=950');
        if (!win) return;
        win.document.write(`<!doctype html>
<html lang="id"><head><meta charset="utf-8"/><title>Notulen Rapat — ${escapeHtml(m.title)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #111827; padding: 32px; line-height: 1.55; }
  .kop { border-bottom: 3px double #111827; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
  .kop h1 { margin: 0; font-size: 16px; text-transform: uppercase; }
  .kop p { margin: 2px 0; font-size: 12px; color: #4B5563; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12px; }
  th, td { border: 1px solid #D1D5DB; padding: 7px 9px; text-align: left; vertical-align: top; }
  th { background: #F3F4F6; }
  .box { border: 1px solid #D1D5DB; padding: 12px; border-radius: 6px; margin-top: 6px; font-size: 13px; }
  .sign { display: flex; justify-content: space-between; margin-top: 44px; font-size: 12px; text-align: center; }
  .sign div { width: 42%; }
</style></head><body>
<div class="kop">
  <p>ORGANISASI SISWA INTRA SEKOLAH (OSIS)</p>
  <h1>SMK NEGERI 1 AIR PUTIH — NOTULEN &amp; DAFTAR HADIR RAPAT</h1>
  <p>Periode Kepengurusan 2026/2027</p>
</div>
<table>
  <tr><th style="width:24%;">Tema Rapat</th><td><strong>${escapeHtml(m.title)}</strong></td></tr>
  <tr><th>Tanggal &amp; Lokasi</th><td>${escapeHtml(formatDate(m.meeting_date))} • ${escapeHtml(m.location || 'Ruang OSIS')}</td></tr>
  <tr><th>Pimpinan Rapat</th><td>${escapeHtml(m.leader_name || '-')}</td></tr>
  <tr><th>Jumlah Hadir</th><td>${m.attendees_count} Pengurus</td></tr>
</table>
<p><strong>Agenda Pembahasan:</strong></p>
<div class="box">${escapeHtml(m.agenda)}</div>
<p style="margin-top:14px;"><strong>Keputusan &amp; Hasil Rapat:</strong></p>
<div class="box">${escapeHtml(m.decisions)}</div>
${m.follow_up ? `<p style="margin-top:14px;"><strong>Tindak Lanjut:</strong></p><div class="box">${escapeHtml(m.follow_up)}</div>` : ''}
${m.pembina_note ? `<p style="margin-top:14px;"><strong>Disposisi Pembina OSIS:</strong></p><div class="box">${escapeHtml(m.pembina_note)}</div>` : ''}
${attRows ? `<p style="margin-top:18px;"><strong>Daftar Hadir Pengurus:</strong></p><table><thead><tr><th>No</th><th>Nama</th><th>Jabatan</th><th>Status</th><th>Ket.</th></tr></thead><tbody>${attRows}</tbody></table>` : ''}
<div class="sign">
  <div>Mengetahui,<br/>Pembina OSIS SMKN 1 Air Putih<br/><br/><br/><br/>____________________________</div>
  <div>Air Putih, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br/>Sekretaris Umum OSIS<br/><br/><br/><br/><strong>${escapeHtml(m.creator?.name || 'Sekretaris OSIS')}</strong></div>
</div>
</body></html>`);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`${portalBase}/notulen/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post(`${portalBase}/notulen`, { onSuccess: () => setModalOpen(false) });
        }
    };

    const officerById = useMemo(() => {
        const map = new Map<number, OfficerOption>();
        officers.forEach((o) => map.set(o.id, o));
        return map;
    }, [officers]);

    const filteredAttendanceDraft = useMemo(() => {
        const q = attendanceSearch.trim().toLowerCase();
        if (!q) return attendanceDraft;
        return attendanceDraft.filter((row) => {
            const o = officerById.get(row.officer_profile_id);
            if (!o) return false;
            return (
                o.full_name.toLowerCase().includes(q) ||
                o.position_title.toLowerCase().includes(q) ||
                o.division_name.toLowerCase().includes(q)
            );
        });
    }, [attendanceDraft, attendanceSearch, officerById]);

    const filteredSummary = useMemo(() => {
        const q = rekapSearch.trim().toLowerCase();
        if (!q) return attendanceSummary;
        return attendanceSummary.filter(
            (r) =>
                r.full_name.toLowerCase().includes(q) ||
                r.position_title.toLowerCase().includes(q) ||
                r.division_name.toLowerCase().includes(q)
        );
    }, [attendanceSummary, rekapSearch]);

    return (
        <AdminLayout
            title="Notulen Rapat & Presensi Pengurus"
            breadcrumb="Notulen & Presensi"
            actions={
                canManage ? (
                    <Button size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Catat Notulen Rapat
                    </Button>
                ) : undefined
            }
        >
            <Head title="Notulen Rapat & Presensi Pengurus" />

            {/* Tab Switcher */}
            <div className="mb-5 flex gap-2 border-b border-slate-200 pb-2">
                <button
                    type="button"
                    onClick={() => setActiveTab('minutes')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'minutes'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <ClipboardList className="h-3.5 w-3.5" /> Daftar Notulen Rapat
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('attendance')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'attendance'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <BarChart3 className="h-3.5 w-3.5" /> Rekap Keaktifan Pengurus ({attendanceSummary.length})
                </button>
            </div>

            {activeTab === 'minutes' ? (
                <>
                    <Card className="mb-6 p-4">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                router.get(`${portalBase}/notulen`, { search }, { preserveState: true });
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
                            description="Dokumentasikan hasil rapat pengurus OSIS, presensi 51 pengurus, keputusan, dan tindak lanjutnya di sini."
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
                                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                                    <Users className="h-3.5 w-3.5" /> {m.attendees_count} Hadir
                                                    {m.attendances && m.attendances.length > 0
                                                        ? ` (${m.attendances.length} tercatat)`
                                                        : ''}
                                                </span>
                                            </div>
                                            <h2 className="mt-1.5 text-lg font-extrabold text-[#26354B]">{m.title}</h2>
                                            {m.leader_name && (
                                                <p className="mt-0.5 text-xs text-[#718096]">Pimpinan Rapat: {m.leader_name}</p>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap gap-1.5">
                                            <Button size="sm" variant="outline" onClick={() => printMinute(m)}>
                                                <Printer className="h-3.5 w-3.5" /> Cetak
                                            </Button>
                                            {canManage && (
                                                <Button size="sm" variant="outline" onClick={() => openAttendance(m)}>
                                                    <UserCheck className="h-3.5 w-3.5 text-emerald-600" /> Presensi Pengurus
                                                </Button>
                                            )}
                                            {canPembinaReview && (
                                                <Button size="sm" variant="outline" onClick={() => openReview(m)}>
                                                    <MessageSquareQuote className="h-3.5 w-3.5" /> Disposisi
                                                </Button>
                                            )}
                                            {canManage && (
                                                <>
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
                                                </>
                                            )}
                                        </div>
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

                                    {m.pembina_status && (
                                        <div
                                            className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                                                PEMBINA_STATUS_LABELS[m.pembina_status]?.style || 'border-slate-200 bg-slate-50 text-slate-700'
                                            }`}
                                        >
                                            <p className="font-bold">
                                                {PEMBINA_STATUS_LABELS[m.pembina_status]?.label || 'Disposisi Pembina'}
                                                {m.pembina_reviewer?.name ? ` • ${m.pembina_reviewer.name}` : ''}
                                            </p>
                                            {m.pembina_note && <p className="mt-0.5 whitespace-pre-line">{m.pembina_note}</p>}
                                        </div>
                                    )}
                                </Card>
                            ))}
                        </div>
                    )}

                    <Pagination links={minutes.links} />
                </>
            ) : (
                <Card className="p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Rekap Kehadiran Rapat Pengurus OSIS</h2>
                            <p className="text-xs text-slate-500">
                                Persentase keaktifan seluruh pengurus berdasarkan daftar hadir notulen rapat yang tercatat.
                            </p>
                        </div>
                        <Input
                            value={rekapSearch}
                            onChange={(e) => setRekapSearch(e.target.value)}
                            placeholder="Cari nama / jabatan / sekbid..."
                            className="w-64"
                        />
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-600">
                                <tr>
                                    <th className="px-3 py-2.5">No</th>
                                    <th className="px-3 py-2.5">Nama Pengurus</th>
                                    <th className="px-3 py-2.5">Jabatan / Divisi</th>
                                    <th className="px-3 py-2.5 text-center">Hadir</th>
                                    <th className="px-3 py-2.5 text-center">Izin</th>
                                    <th className="px-3 py-2.5 text-center">Sakit</th>
                                    <th className="px-3 py-2.5 text-center">Alfa</th>
                                    <th className="px-3 py-2.5 text-right">Keaktifan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {filteredSummary.map((row, idx) => (
                                    <tr key={row.officer_profile_id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2.5 font-mono text-slate-400">{idx + 1}</td>
                                        <td className="px-3 py-2.5 font-bold text-slate-900">
                                            {row.full_name}
                                            {row.class_name && (
                                                <span className="ml-1.5 font-normal text-slate-500">({row.class_name})</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5 text-slate-600">
                                            {row.position_title}
                                            <span className="block text-[10px] text-slate-400">{row.division_name}</span>
                                        </td>
                                        <td className="px-3 py-2.5 text-center font-bold text-emerald-700">{row.hadir}</td>
                                        <td className="px-3 py-2.5 text-center font-semibold text-amber-700">{row.izin}</td>
                                        <td className="px-3 py-2.5 text-center font-semibold text-sky-700">{row.sakit}</td>
                                        <td className="px-3 py-2.5 text-center font-semibold text-rose-700">{row.alfa}</td>
                                        <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                                            {row.rate === null ? '—' : `${row.rate}%`}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {/* Modal Tambah / Edit Notulen */}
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

            {/* Modal Presensi 51 Pengurus */}
            <Modal
                open={Boolean(attendanceMinute)}
                onClose={() => setAttendanceMinute(null)}
                title={attendanceMinute ? `Presensi Rapat: ${attendanceMinute.title}` : 'Presensi Pengurus'}
                maxWidth="max-w-3xl"
            >
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Input
                            value={attendanceSearch}
                            onChange={(e) => setAttendanceSearch(e.target.value)}
                            placeholder="Cari nama pengurus / sekbid..."
                            className="w-60"
                        />
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    setAttendanceDraft((prev) => prev.map((r) => ({ ...r, status: 'hadir' })))
                                }
                            >
                                Tandai Semua Hadir
                            </Button>
                        </div>
                    </div>

                    <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 uppercase text-slate-600">
                                <tr>
                                    <th className="px-3 py-2">Pengurus</th>
                                    <th className="px-3 py-2">Status Kehadiran</th>
                                    <th className="px-3 py-2">Catatan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {filteredAttendanceDraft.map((row) => {
                                    const officer = officerById.get(row.officer_profile_id);
                                    if (!officer) return null;
                                    return (
                                        <tr key={row.officer_profile_id}>
                                            <td className="px-3 py-2">
                                                <p className="font-bold text-slate-900">{officer.full_name}</p>
                                                <p className="text-[10px] text-slate-500">
                                                    {officer.position_title} • {officer.division_name}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2">
                                                <div className="inline-flex gap-1">
                                                    {(['hadir', 'izin', 'sakit', 'alfa'] as const).map((st) => (
                                                        <button
                                                            key={st}
                                                            type="button"
                                                            onClick={() =>
                                                                updateAttendanceRow(row.officer_profile_id, { status: st })
                                                            }
                                                            className={`rounded px-2 py-1 text-[10px] font-bold uppercase transition ${
                                                                row.status === st
                                                                    ? st === 'hadir'
                                                                        ? 'bg-emerald-600 text-white'
                                                                        : st === 'izin'
                                                                          ? 'bg-amber-500 text-white'
                                                                          : st === 'sakit'
                                                                            ? 'bg-sky-600 text-white'
                                                                            : 'bg-rose-600 text-white'
                                                                    : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                                                            }`}
                                                        >
                                                            {st}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2">
                                                <Input
                                                    value={row.note}
                                                    onChange={(e) =>
                                                        updateAttendanceRow(row.officer_profile_id, {
                                                            note: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Opsional..."
                                                    className="h-7 text-xs"
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                        <Button variant="outline" onClick={() => setAttendanceMinute(null)}>
                            Batal
                        </Button>
                        <Button onClick={submitAttendance} disabled={savingAttendance}>
                            {savingAttendance ? 'Menyimpan...' : 'Simpan Daftar Hadir'}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal Disposisi Pembina */}
            <Modal
                open={Boolean(reviewingMinute)}
                onClose={() => setReviewingMinute(null)}
                title="Disposisi / Catatan Pembina OSIS"
                description={reviewingMinute?.title}
            >
                <form onSubmit={submitReview} className="space-y-4">
                    <div>
                        <Label>Status Disposisi</Label>
                        <Select
                            value={reviewForm.data.pembina_status}
                            onChange={(e) =>
                                reviewForm.setData(
                                    'pembina_status',
                                    e.target.value as 'approved' | 'revision' | 'noted'
                                )
                            }
                        >
                            <option value="approved">Disetujui Pembina</option>
                            <option value="noted">Catatan / Arahan</option>
                            <option value="revision">Perlu Revisi / Perbaikan</option>
                        </Select>
                    </div>
                    <div>
                        <Label>Catatan / Arahan Pembina</Label>
                        <Textarea
                            rows={4}
                            value={reviewForm.data.pembina_note}
                            onChange={(e) => reviewForm.setData('pembina_note', e.target.value)}
                            placeholder="Tuliskan arahan resmi Pembina OSIS untuk hasil rapat ini..."
                        />
                    </div>
                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <Button variant="outline" onClick={() => setReviewingMinute(null)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={reviewForm.processing}>
                            {reviewForm.processing ? 'Menyimpan...' : 'Simpan Disposisi'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`${portalBase}/notulen/${deleting.id}`, { onSuccess: () => setDeleting(null) });
                }}
                title="Hapus Notulen Rapat?"
                description={`Notulen "${deleting?.title}" akan dihapus dari daftar aktif.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}
