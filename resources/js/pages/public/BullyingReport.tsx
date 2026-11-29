import React, { useEffect, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    FileUp,
    KeyRound,
    Lock,
    Search,
    Send,
    ShieldAlert,
    ShieldCheck,
} from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { SharedPageProps } from '@/types';
import { formatDate } from '@/lib/utils';

export default function PublicBullyingReport({
    categories = [],
    urgencies = {},
}: {
    categories: string[];
    urgencies: Record<string, string>;
}) {
    const { props } = usePage<SharedPageProps>();
    const [activeTab, setActiveTab] = useState<'report' | 'track'>('report');

    const ticketFlash = props.flash?.bullying_ticket;
    const trackResult = props.flash?.bullying_track;

    useEffect(() => {
        if (trackResult) setActiveTab('track');
    }, [trackResult]);

    const form = useForm<{
        reporter_role: 'korban' | 'saksi';
        reporter_name: string;
        reporter_class: string;
        reporter_contact: string;
        category: string;
        reported_person: string;
        incident_location: string;
        incident_date: string;
        urgency: string;
        chronology: string;
        evidence: File | null;
        website_url: string;
    }>({
        reporter_role: 'korban',
        reporter_name: '',
        reporter_class: '',
        reporter_contact: '',
        category: categories[0] || 'Verbal (Mengejek, Menghina, Mengancam)',
        reported_person: '',
        incident_location: '',
        incident_date: '',
        urgency: 'medium',
        chronology: '',
        evidence: null,
        website_url: '',
    });

    const trackForm = useForm({
        ticket_code: '',
        pin: '',
    });

    const submitReport = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/pengaduan-bullying', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('reported_person', 'incident_location', 'chronology', 'evidence'),
        });
    };

    const submitTrack = (e: React.FormEvent) => {
        e.preventDefault();
        trackForm.post('/pengaduan-bullying/cek', {
            preserveScroll: true,
        });
    };

    return (
        <PublicLayout>
            <Head title="Pengaduan Bullying & Perlindungan Siswa — OSIS SMK Negeri 1 Air Putih" />

            {/* Header Band */}
            <section className="bg-editorial-grid border-b border-[var(--ed-border)] bg-[var(--ed-bg)] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-rose-500">
                        <ShieldAlert className="h-4 w-4" />
                        KANAL RAHASIA ANTI-BULLYING • GURU BK &amp; PEMBINA
                    </span>
                    <h1 className="font-display mt-3 text-4xl font-bold uppercase leading-[1.02] tracking-[-0.03em] text-[var(--ed-text)] sm:text-6xl">
                        STOP <span className="text-[var(--ed-accent)]">PERUNDUNGAN.</span> KAMU TIDAK SENDIRI.
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ed-text-2)]">
                        Laporkan segala bentuk perundungan (fisik, verbal, siber, pengucilan, atau pemalakan) di
                        lingkungan SMK Negeri 1 Air Putih secara aman dan rahasia. Laporan diteruskan{' '}
                        <strong className="text-[var(--ed-text)]">langsung ke Guru BK &amp; Pembina OSIS</strong> —
                        tidak dapat dilihat oleh sesama siswa.
                    </p>

                    {/* Tab Switcher */}
                    <div className="mt-8 inline-flex rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-1">
                        <button
                            type="button"
                            onClick={() => setActiveTab('report')}
                            className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition ${
                                activeTab === 'report'
                                    ? 'bg-[#F4C430] text-[#0B0D0E]'
                                    : 'text-[var(--ed-text-2)] hover:text-[var(--ed-text)]'
                            }`}
                        >
                            <ShieldAlert className="h-3.5 w-3.5" /> Buat Laporan
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('track')}
                            className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition ${
                                activeTab === 'track'
                                    ? 'bg-[#F4C430] text-[#0B0D0E]'
                                    : 'text-[var(--ed-text-2)] hover:text-[var(--ed-text)]'
                            }`}
                        >
                            <Search className="h-3.5 w-3.5" /> Cek Status Tiket
                        </button>
                    </div>
                </div>
            </section>

            {/* Body */}
            <section className="bg-[var(--ed-bg)] py-14">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            {/* One-Time Generated Ticket + PIN Card */}
                            {ticketFlash && (
                                <div className="mb-6 rounded-[8px] border-2 border-[#F4C430] bg-[#161B22] p-6 text-[#F3F4F1] shadow-elevated">
                                    <div className="flex items-start gap-3">
                                        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#F4C430]" />
                                        <div className="flex-1">
                                            <p className="font-mono text-xs uppercase tracking-wider text-[#F4C430]">
                                                SIMPAN KODE TIKET &amp; PIN INI SEKARANG!
                                            </p>
                                            <h2 className="font-display mt-1 text-xl font-bold text-white">
                                                Laporan Berhasil Diterima Guru BK
                                            </h2>
                                            <p className="mt-1.5 text-xs text-[#A1A8AE]">
                                                Demi keamanan privasi Anda, PIN ini hanya ditampilkan <strong>satu kali</strong>.
                                                Screenshot atau catat untuk mengecek status penanganan di tab &ldquo;Cek Status Tiket&rdquo;.
                                            </p>
                                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                <div className="rounded-[6px] border border-white/15 bg-[#0B0D0E] p-3.5">
                                                    <p className="font-mono text-[10px] uppercase text-[#8FA3B0]">
                                                        KODE TIKET
                                                    </p>
                                                    <p className="mt-1 font-mono text-lg font-bold tracking-wider text-[#F4C430]">
                                                        {ticketFlash.ticket_code}
                                                    </p>
                                                </div>
                                                <div className="rounded-[6px] border border-white/15 bg-[#0B0D0E] p-3.5">
                                                    <p className="font-mono text-[10px] uppercase text-[#8FA3B0]">
                                                        PIN RAHASIA (6 DIGIT)
                                                    </p>
                                                    <p className="mt-1 font-mono text-lg font-bold tracking-widest text-white">
                                                        {ticketFlash.pin}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'report' ? (
                                <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 shadow-xs sm:p-8">
                                    <div className="mb-6 border-b border-[var(--ed-border)] pb-4">
                                        <h2 className="font-display text-xl font-bold text-[var(--ed-text)]">
                                            Formulir Pengaduan Perundungan (Rahasia)
                                        </h2>
                                        <p className="mt-1 text-xs text-[var(--ed-muted)]">
                                            Ceritakan kejadian sejujurnya. Identitas pelapor boleh dikosongkan.
                                        </p>
                                    </div>

                                    <form onSubmit={submitReport} className="space-y-5">
                                        <div className="hidden" aria-hidden="true">
                                            <input
                                                type="text"
                                                tabIndex={-1}
                                                autoComplete="off"
                                                value={form.data.website_url}
                                                onChange={(e) => form.setData('website_url', e.target.value)}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <Label htmlFor="reporter_role">Melapor Sebagai *</Label>
                                                <Select
                                                    id="reporter_role"
                                                    value={form.data.reporter_role}
                                                    onChange={(e) =>
                                                        form.setData('reporter_role', e.target.value as 'korban' | 'saksi')
                                                    }
                                                >
                                                    <option value="korban">Korban Langsung</option>
                                                    <option value="saksi">Saksi / Teman Korban</option>
                                                </Select>
                                            </div>
                                            <div>
                                                <Label htmlFor="urgency">Tingkat Urgensi *</Label>
                                                <Select
                                                    id="urgency"
                                                    value={form.data.urgency}
                                                    onChange={(e) => form.setData('urgency', e.target.value)}
                                                >
                                                    {Object.entries(urgencies).map(([k, v]) => (
                                                        <option key={k} value={k}>
                                                            {v}
                                                        </option>
                                                    ))}
                                                </Select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                            <div>
                                                <Label htmlFor="reporter_name">Nama Pelapor (Opsional)</Label>
                                                <Input
                                                    id="reporter_name"
                                                    value={form.data.reporter_name}
                                                    onChange={(e) => form.setData('reporter_name', e.target.value)}
                                                    placeholder="Boleh kosong"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="reporter_class">Kelas (Opsional)</Label>
                                                <Input
                                                    id="reporter_class"
                                                    value={form.data.reporter_class}
                                                    onChange={(e) => form.setData('reporter_class', e.target.value)}
                                                    placeholder="Contoh: X TKJ 2"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="reporter_contact">Kontak WA (Opsional)</Label>
                                                <Input
                                                    id="reporter_contact"
                                                    value={form.data.reporter_contact}
                                                    onChange={(e) => form.setData('reporter_contact', e.target.value)}
                                                    placeholder="Jika berkenan dihubungi BK"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <Label htmlFor="category">Jenis Perundungan *</Label>
                                            <Select
                                                id="category"
                                                value={form.data.category}
                                                onChange={(e) => form.setData('category', e.target.value)}
                                                required
                                            >
                                                {categories.map((cat) => (
                                                    <option key={cat} value={cat}>
                                                        {cat}
                                                    </option>
                                                ))}
                                            </Select>
                                            {form.errors.category && (
                                                <p className="mt-1 text-xs text-rose-500">{form.errors.category}</p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                            <div>
                                                <Label htmlFor="reported_person">Pihak Terlapor (Opsional)</Label>
                                                <Input
                                                    id="reported_person"
                                                    value={form.data.reported_person}
                                                    onChange={(e) => form.setData('reported_person', e.target.value)}
                                                    placeholder="Nama / kelas / ciri-ciri"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="incident_location">Lokasi Kejadian</Label>
                                                <Input
                                                    id="incident_location"
                                                    value={form.data.incident_location}
                                                    onChange={(e) => form.setData('incident_location', e.target.value)}
                                                    placeholder="Contoh: Kantin / Koridor / Grup WA"
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="incident_date">Tanggal Kejadian</Label>
                                                <Input
                                                    id="incident_date"
                                                    type="date"
                                                    value={form.data.incident_date}
                                                    onChange={(e) => form.setData('incident_date', e.target.value)}
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <Label htmlFor="chronology">Kronologi Kejadian *</Label>
                                            <Textarea
                                                id="chronology"
                                                rows={6}
                                                value={form.data.chronology}
                                                onChange={(e) => form.setData('chronology', e.target.value)}
                                                placeholder="Jelaskan apa yang terjadi, kapan mulai terjadi, siapa saja yang menyaksikan, serta bantuan apa yang paling dibutuhkan saat ini (minimal 20 karakter)..."
                                                required
                                            />
                                            {form.errors.chronology && (
                                                <p className="mt-1 text-xs text-rose-500">{form.errors.chronology}</p>
                                            )}
                                        </div>

                                        <div>
                                            <Label htmlFor="evidence">Lampiran Bukti Privat (Opsional)</Label>
                                            <label className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-dashed border-[var(--ed-border)] bg-[var(--ed-bg)] px-4 py-3 text-xs text-[var(--ed-text-2)] transition hover:border-[#F4C430]">
                                                <FileUp className="h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                                <span className="truncate">
                                                    {form.data.evidence
                                                        ? form.data.evidence.name
                                                        : 'Unggah tangkapan layar chat, foto, atau PDF (Maks. 10 MB — disimpan privat)'}
                                                </span>
                                                <input
                                                    id="evidence"
                                                    type="file"
                                                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                                                    className="hidden"
                                                    onChange={(e) =>
                                                        form.setData('evidence', e.target.files?.[0] || null)
                                                    }
                                                />
                                            </label>
                                            {form.errors.evidence && (
                                                <p className="mt-1 text-xs text-rose-500">{form.errors.evidence}</p>
                                            )}
                                        </div>

                                        <Button type="submit" size="lg" disabled={form.processing} className="w-full sm:w-auto">
                                            <Send className="h-4 w-4" />
                                            {form.processing ? 'Mengirim Secara Privat...' : 'Kirim Pengaduan ke Guru BK'}
                                        </Button>
                                    </form>
                                </div>
                            ) : (
                                <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 shadow-xs sm:p-8">
                                    <div className="mb-6 flex items-center gap-2.5 border-b border-[var(--ed-border)] pb-4">
                                        <KeyRound className="h-5 w-5 text-[var(--ed-accent)]" />
                                        <div>
                                            <h2 className="font-display text-xl font-bold text-[var(--ed-text)]">
                                                Lacak Status Laporan Secara Privat
                                            </h2>
                                            <p className="text-xs text-[var(--ed-muted)]">
                                                Masukkan Kode Tiket dan PIN 6 digit yang Anda terima saat melapor.
                                            </p>
                                        </div>
                                    </div>

                                    <form onSubmit={submitTrack} className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <Label htmlFor="ticket_code">Kode Tiket *</Label>
                                                <Input
                                                    id="ticket_code"
                                                    value={trackForm.data.ticket_code}
                                                    onChange={(e) =>
                                                        trackForm.setData('ticket_code', e.target.value.toUpperCase())
                                                    }
                                                    placeholder="Contoh: BLY-2026-AB12C"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <Label htmlFor="pin">PIN Rahasia (6 Digit) *</Label>
                                                <Input
                                                    id="pin"
                                                    type="password"
                                                    maxLength={6}
                                                    value={trackForm.data.pin}
                                                    onChange={(e) => trackForm.setData('pin', e.target.value)}
                                                    placeholder="••••••"
                                                    required
                                                />
                                            </div>
                                        </div>
                                        {trackForm.errors.ticket_code && (
                                            <p className="text-xs font-medium text-rose-500">
                                                {trackForm.errors.ticket_code}
                                            </p>
                                        )}
                                        <Button type="submit" disabled={trackForm.processing}>
                                            <Search className="h-4 w-4" />
                                            {trackForm.processing ? 'Memeriksa...' : 'Cek Status Penanganan'}
                                        </Button>
                                    </form>

                                    {trackResult && (
                                        <div className="mt-6 rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-bg)] p-5">
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ed-border)] pb-3">
                                                <span className="font-mono text-sm font-bold text-[var(--ed-accent)]">
                                                    {trackResult.ticket_code}
                                                </span>
                                                <span className="rounded-[4px] bg-[#F4C430] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#0B0D0E]">
                                                    {trackResult.status_label}
                                                </span>
                                            </div>
                                            <dl className="mt-4 space-y-2 text-sm">
                                                <div className="flex justify-between gap-4">
                                                    <dt className="text-[var(--ed-muted)]">Kategori</dt>
                                                    <dd className="text-right font-semibold text-[var(--ed-text)]">
                                                        {trackResult.category}
                                                    </dd>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <dt className="text-[var(--ed-muted)]">Urgensi</dt>
                                                    <dd className="font-semibold text-[var(--ed-text)]">
                                                        {trackResult.urgency_label}
                                                    </dd>
                                                </div>
                                                <div className="flex justify-between gap-4">
                                                    <dt className="text-[var(--ed-muted)]">Terakhir Diperbarui</dt>
                                                    <dd className="font-mono text-xs text-[var(--ed-text-2)]">
                                                        {formatDate(trackResult.updated_at)}
                                                    </dd>
                                                </div>
                                            </dl>
                                            <div className="mt-4 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-4">
                                                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ed-accent)]">
                                                    PESAN TINDAK LANJUT DARI GURU BK
                                                </p>
                                                <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--ed-text)]">
                                                    {trackResult.bk_response ||
                                                        'Laporan Anda sudah diterima dan sedang dalam antrean penelaahan tertutup oleh Guru BK.'}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Sidebar Privacy & Emergency */}
                        <div className="space-y-5 lg:col-span-5">
                            <div className="rounded-[8px] border border-rose-500/40 bg-[#161B22] p-6 text-[#F3F4F1]">
                                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-rose-400">
                                    <AlertTriangle className="h-4 w-4" /> KONDISI DARURAT?
                                </div>
                                <p className="mt-2.5 text-sm leading-relaxed text-[#A1A8AE]">
                                    Jika saat ini terjadi kekerasan fisik langsung atau ancaman keselamatan jiwa di
                                    lingkungan sekolah, <strong>jangan tunggu balasan online</strong> — segera temui{' '}
                                    <strong className="text-white">Ruang Guru BK, Wali Kelas, atau Guru Piket</strong>{' '}
                                    terdekat.
                                </p>
                            </div>

                            <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6">
                                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ed-accent)]">
                                    <Lock className="h-4 w-4" /> Jaminan Kerahasiaan Akses
                                </div>
                                <ul className="mt-3 space-y-2.5 text-sm text-[var(--ed-text-2)]">
                                    <li className="flex gap-2.5">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                        <span>
                                            <strong className="text-[var(--ed-text)]">Akses Eksklusif:</strong> Hanya{' '}
                                            <strong>Guru BK</strong> dan <strong>Pembina OSIS</strong> yang memiliki
                                            izin membaca detail laporan.
                                        </span>
                                    </li>
                                    <li className="flex gap-2.5">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                        <span>
                                            <strong className="text-[var(--ed-text)]">Terisolasi dari Siswa:</strong>{' '}
                                            Seluruh akun pengurus siswa (OSIS/Sekbid) diblokir total dari modul ini.
                                        </span>
                                    </li>
                                    <li className="flex gap-2.5">
                                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                        <span>
                                            <strong className="text-[var(--ed-text)]">Bukti Privat &amp; Audit Log:</strong>{' '}
                                            Lampiran bukti disimpan di penyimpanan tertutup dan setiap pembukaan laporan
                                            tercatat otomatis di log audit.
                                        </span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}

