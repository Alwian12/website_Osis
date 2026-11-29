import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Search, Send, ShieldAlert } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, FieldError, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedPageProps } from '@/types';
import { formatDateTime, REPORT_TYPE_LABELS } from '@/lib/utils';

interface TrackedReportFound {
    not_found?: false;
    report_number: string;
    participant_reference?: string | null;
    report_type: string;
    status: string;
    created_at: string;
    competition?: { id: number; name: string } | null;
    updates?: Array<{ id: number; note: string; status: string; created_at: string }>;
}

interface TrackedReportNotFound {
    not_found: true;
    query: string;
}

export default function PublicReportForm({
    competitions,
    trackedReport,
    trackQuery,
}: {
    competitions: Array<{ id: number; name: string }>;
    trackedReport?: TrackedReportFound | TrackedReportNotFound | null;
    trackQuery?: string;
}) {
    const { props } = usePage<SharedPageProps>();
    const reportNumber = props.flash?.report_number;
    const [nomor, setNomor] = useState(trackQuery || '');

    const form = useForm({
        reporter_name: '',
        reporter_class: '',
        competition_id: '',
        participant_reference: '',
        report_type: 'name_missing',
        description: '',
        contact_info: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/lapor-kesalahan', {
            onSuccess: () => form.reset(),
        });
    };

    const handleTrack = (e: React.FormEvent) => {
        e.preventDefault();
        if (!nomor.trim()) return;
        router.get('/lapor-kesalahan', { nomor: nomor.trim() }, { preserveState: true, preserveScroll: true });
    };

    return (
        <PublicLayout>
            <Head title="Lapor Kesalahan Data" />

            <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                        Pelaporan Tanpa Login
                    </p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        Lapor & Lacak Kesalahan Data
                    </h1>
                    <p className="mt-2 text-sm text-[#718096]">
                        Laporkan jika nama belum muncul di daftar peserta, salah ejaan, salah kelas, atau informasi
                        lomba keliru. Pengurus OSIS akan memeriksa dan memperbarui data secara manual.
                    </p>
                </div>

                {/* Track Existing Report */}
                <Card className="mb-8 p-6">
                    <h2 className="text-sm font-bold text-[#26354B]">Lacak Status Laporan Kamu</h2>
                    <p className="mt-1 text-xs text-[#718096]">
                        Masukkan nomor referensi laporan (contoh: <code className="font-mono">RPT-20261128-0001</code>)
                        untuk melihat perkembangan penanganan dari OSIS.
                    </p>
                    <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                            <Input
                                value={nomor}
                                onChange={(e) => setNomor(e.target.value)}
                                placeholder="Masukkan nomor referensi RPT-..."
                                className="pl-10 font-mono"
                            />
                        </div>
                        <Button type="submit" variant="outline">
                            Cek Status
                        </Button>
                    </form>

                    {trackedReport && trackedReport.not_found && (
                        <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                            Laporan dengan nomor <code className="font-mono font-bold">{trackedReport.query}</code>{' '}
                            tidak ditemukan. Periksa kembali penulisan nomor referensi kamu.
                        </p>
                    )}

                    {trackedReport && !trackedReport.not_found && (
                        <div className="mt-4 rounded-2xl border border-[#CFD8E2] bg-[#E7ECF1] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <span className="font-mono text-xs font-bold text-sage-700">
                                        {trackedReport.report_number}
                                    </span>
                                    <p className="mt-0.5 text-sm font-bold text-[#26354B]">
                                        {REPORT_TYPE_LABELS[trackedReport.report_type] || trackedReport.report_type}
                                        {trackedReport.participant_reference
                                            ? ` — ${trackedReport.participant_reference}`
                                            : ''}
                                    </p>
                                    <p className="text-xs text-[#718096]">
                                        {trackedReport.competition?.name || 'Umum'} • Dilaporkan{' '}
                                        {formatDateTime(trackedReport.created_at)}
                                    </p>
                                </div>
                                <StatusBadge status={trackedReport.status} />
                            </div>
                            {trackedReport.updates && trackedReport.updates.length > 0 && (
                                <div className="mt-4 space-y-2 border-t border-[#CFD8E2] pt-3">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#718096]">
                                        Catatan Penanganan OSIS
                                    </p>
                                    {trackedReport.updates.map((u) => (
                                        <div key={u.id} className="rounded-xl bg-white p-3 text-xs text-[#34465B]">
                                            <div className="flex items-center justify-between gap-2">
                                                <StatusBadge status={u.status} />
                                                <span className="text-[11px] text-[#718096]">
                                                    {formatDateTime(u.created_at)}
                                                </span>
                                            </div>
                                            <p className="mt-1.5">{u.note}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </Card>

                {reportNumber && (
                    <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
                        <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            <div>
                                <p className="text-sm font-bold">Laporan Berhasil Dikirim!</p>
                                <p className="mt-1 text-xs leading-relaxed">
                                    Simpan nomor referensi laporan kamu:{' '}
                                    <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-emerald-800 shadow-sm">
                                        {reportNumber}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                <Card className="p-6 sm:p-8">
                    <h2 className="mb-5 text-base font-bold text-[#26354B]">Kirim Laporan Baru</h2>
                    <form onSubmit={submit} className="space-y-5">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Nama Pelapor</Label>
                                <Input
                                    value={form.data.reporter_name}
                                    onChange={(e) => form.setData('reporter_name', e.target.value)}
                                    placeholder="Nama lengkap kamu"
                                    required
                                />
                                <FieldError message={form.errors.reporter_name} />
                            </div>
                            <div>
                                <Label>Kelas Pelapor</Label>
                                <Input
                                    value={form.data.reporter_class}
                                    onChange={(e) => form.setData('reporter_class', e.target.value)}
                                    placeholder="Contoh: XI-2"
                                    required
                                />
                                <FieldError message={form.errors.reporter_class} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <Label>Cabang Lomba Terkait</Label>
                                <Select
                                    value={form.data.competition_id}
                                    onChange={(e) => form.setData('competition_id', e.target.value)}
                                >
                                    <option value="">Pilih cabang lomba (opsional)</option>
                                    {competitions.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </Select>
                                <FieldError message={form.errors.competition_id} />
                            </div>
                            <div>
                                <Label>Jenis Masalah</Label>
                                <Select
                                    value={form.data.report_type}
                                    onChange={(e) => form.setData('report_type', e.target.value)}
                                    required
                                >
                                    {Object.entries(REPORT_TYPE_LABELS).map(([val, label]) => (
                                        <option key={val} value={val}>
                                            {label}
                                        </option>
                                    ))}
                                </Select>
                                <FieldError message={form.errors.report_type} />
                            </div>
                        </div>

                        <div>
                            <Label>Nama Peserta / Tim yang Dilaporkan</Label>
                            <Input
                                value={form.data.participant_reference}
                                onChange={(e) => form.setData('participant_reference', e.target.value)}
                                placeholder="Contoh: Andi Saputra / Tim Garuda X-1"
                                required
                            />
                            <FieldError message={form.errors.participant_reference} />
                        </div>

                        <div>
                            <Label>Keterangan Detail Masalah</Label>
                            <Textarea
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="Jelaskan kesalahan yang ditemukan dan data yang benar seharusnya..."
                                className="min-h-[120px]"
                                required
                            />
                            <FieldError message={form.errors.description} />
                        </div>

                        <div>
                            <Label>Kontak Opsional (Hanya untuk Pengurus OSIS)</Label>
                            <Input
                                value={form.data.contact_info}
                                onChange={(e) => form.setData('contact_info', e.target.value)}
                                placeholder="Contoh: Ketua Kelas XI-2 / Instagram / Nomor WA (tidak dipublikasikan)"
                            />
                            <FieldError message={form.errors.contact_info} />
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl bg-[#E7ECF1] p-3.5 text-xs text-[#34465B]">
                            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sage-600" />
                            <span>
                                Data kontak opsional bersifat privat dan hanya dapat dilihat oleh Ketua & Sekretaris
                                OSIS untuk keperluan konfirmasi perbaikan data.
                            </span>
                        </div>

                        <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
                            <Send className="h-4 w-4" />
                            {form.processing ? 'Mengirim Laporan...' : 'Kirim Laporan Kesalahan'}
                        </Button>
                    </form>
                </Card>
            </div>
        </PublicLayout>
    );
}
