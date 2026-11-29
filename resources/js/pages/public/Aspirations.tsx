import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Lock, MessageSquarePlus, Send, ShieldAlert } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { SharedPageProps } from '@/types';

export default function PublicAspirations({
    categories = [],
    stats,
}: {
    categories: string[];
    stats: {
        total: number;
        in_progress: number;
        resolved: number;
    };
}) {
    const { props } = usePage<SharedPageProps>();
    const { data, setData, post, processing, errors, reset } = useForm({
        sender_name: '',
        sender_class: '',
        category: categories[0] || 'Fasilitas',
        subject: '',
        message: '',
        website_url: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/aspirasi', {
            preserveScroll: true,
            onSuccess: () => reset('subject', 'message'),
        });
    };

    return (
        <PublicLayout>
            <Head title="Aspirasi Siswa — OSIS SMK Negeri 1 Air Putih" />

            {/* Header Band */}
            <section className="bg-editorial-grid border-b border-[var(--ed-border)] bg-[var(--ed-bg)] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ed-accent)]">
                        // KANAL ASPIRASI SISWA SMKN 1 AIR PUTIH
                    </span>
                    <h1 className="font-display mt-3 text-4xl font-bold uppercase leading-[1.02] tracking-[-0.03em] text-[var(--ed-text)] sm:text-6xl">
                        SUARA SISWA, <span className="text-[var(--ed-accent)]">ARAH KEMAJUAN SEKOLAH.</span>
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ed-text-2)]">
                        Ruang resmi bagi seluruh siswa SMK Negeri 1 Air Putih untuk menyampaikan ide, masukan, kritik
                        membangun, dan aspirasi demi kemajuan kegiatan serta lingkungan sekolah.
                    </p>

                    <div className="mt-8 grid max-w-2xl grid-cols-3 divide-x divide-[var(--ed-border)] rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)]">
                        <div className="p-4">
                            <p className="font-display text-2xl font-bold tabular-nums text-[var(--ed-text)]">{stats.total}</p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ed-steel)]">
                                Total Aspirasi
                            </p>
                        </div>
                        <div className="p-4">
                            <p className="font-display text-2xl font-bold tabular-nums text-[var(--ed-accent)]">
                                {stats.in_progress}
                            </p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ed-steel)]">
                                Ditindaklanjuti
                            </p>
                        </div>
                        <div className="p-4">
                            <p className="font-display text-2xl font-bold tabular-nums text-[var(--ed-text)]">{stats.resolved}</p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ed-steel)]">
                                Selesai
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Form + Privacy Sidebar */}
            <section className="bg-[var(--ed-bg)] py-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                        {/* Form */}
                        <div className="lg:col-span-7">
                            {props.flash?.success && (
                                <div className="mb-6 flex items-start gap-3 rounded-[8px] border border-[#F4C430] bg-[var(--ed-surface)] p-4">
                                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ed-accent)]" />
                                    <div className="text-sm text-[var(--ed-text)]">{props.flash.success}</div>
                                </div>
                            )}

                            <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 shadow-xs sm:p-8">
                                <div className="mb-6 flex items-center gap-2.5 border-b border-[var(--ed-border)] pb-4">
                                    <MessageSquarePlus className="h-5 w-5 text-[var(--ed-accent)]" />
                                    <div>
                                        <h2 className="font-display text-xl font-bold text-[var(--ed-text)]">
                                            Formulir Aspirasi Siswa
                                        </h2>
                                        <p className="text-xs text-[var(--ed-muted)]">
                                            Sampaikan dengan bahasa yang jelas, sopan, dan konstruktif.
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={submit} className="space-y-5">
                                    <div className="hidden" aria-hidden="true">
                                        <input
                                            type="text"
                                            tabIndex={-1}
                                            autoComplete="off"
                                            value={data.website_url}
                                            onChange={(e) => setData('website_url', e.target.value)}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <Label htmlFor="sender_name">Nama Lengkap (Opsional)</Label>
                                            <Input
                                                id="sender_name"
                                                value={data.sender_name}
                                                onChange={(e) => setData('sender_name', e.target.value)}
                                                placeholder="Boleh dikosongkan"
                                            />
                                            {errors.sender_name && (
                                                <p className="mt-1 text-xs text-rose-500">{errors.sender_name}</p>
                                            )}
                                        </div>
                                        <div>
                                            <Label htmlFor="sender_class">Kelas / Jurusan (Opsional)</Label>
                                            <Input
                                                id="sender_class"
                                                value={data.sender_class}
                                                onChange={(e) => setData('sender_class', e.target.value)}
                                                placeholder="Contoh: XI RPL 1"
                                            />
                                            {errors.sender_class && (
                                                <p className="mt-1 text-xs text-rose-500">{errors.sender_class}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="category">Kategori Aspirasi *</Label>
                                        <Select
                                            id="category"
                                            value={data.category}
                                            onChange={(e) => setData('category', e.target.value)}
                                            required
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </Select>
                                        {errors.category && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.category}</p>
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="subject">Subjek / Judul Singkat *</Label>
                                        <Input
                                            id="subject"
                                            value={data.subject}
                                            onChange={(e) => setData('subject', e.target.value)}
                                            placeholder="Contoh: Usulan penambahan kegiatan ekstrakurikuler desain"
                                            required
                                        />
                                        {errors.subject && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.subject}</p>
                                        )}
                                    </div>

                                    <div>
                                        <Label htmlFor="message">Isi Aspirasi *</Label>
                                        <Textarea
                                            id="message"
                                            rows={6}
                                            value={data.message}
                                            onChange={(e) => setData('message', e.target.value)}
                                            placeholder="Jelaskan detail aspirasi, lokasi/situasi, serta usulan solusi yang diharapkan (minimal 15 karakter)..."
                                            required
                                        />
                                        {errors.message && (
                                            <p className="mt-1 text-xs text-rose-500">{errors.message}</p>
                                        )}
                                    </div>

                                    <Button type="submit" size="lg" disabled={processing} className="w-full sm:w-auto">
                                        <Send className="h-4 w-4" />
                                        {processing ? 'Mengirim Aspirasi...' : 'Kirim Aspirasi'}
                                    </Button>
                                </form>
                            </div>
                        </div>

                        {/* Privacy & Process Sidebar */}
                        <div className="space-y-5 lg:col-span-5">
                            <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6">
                                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ed-accent)]">
                                    <Lock className="h-4 w-4" /> Kebijakan Privasi &amp; Transparansi
                                </div>
                                <p className="mt-3 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                    Kolom <strong>Nama</strong> dan <strong>Kelas</strong> bersifat opsional. Namun, untuk
                                    menjaga kualitas layanan dan mencegah spam, sistem mencatat waktu pengiriman serta{' '}
                                    <span className="font-medium text-[var(--ed-text)]">hash satu arah dari alamat IP</span>{' '}
                                    (bukan alamat IP mentah) serta membatasi frekuensi pengiriman.
                                </p>
                                <p className="mt-3 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                    Seluruh aspirasi tersimpan secara privat di database internal dan{' '}
                                    <strong className="text-[var(--ed-text)]">
                                        hanya dapat diakses oleh Pengurus Inti OSIS &amp; Guru Pembina
                                    </strong>{' '}
                                    yang memiliki izin resmi. Aspirasi tidak dipublikasikan ke halaman umum.
                                </p>
                            </div>

                            <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] p-6">
                                <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ed-steel)]">
                                    <ShieldAlert className="h-4 w-4 text-[var(--ed-accent)]" /> Alur Penanganan Aspirasi
                                </div>
                                <ol className="mt-4 space-y-3 text-sm text-[var(--ed-text-2)]">
                                    <li className="flex gap-3">
                                        <span className="font-mono text-xs font-bold text-[var(--ed-accent)]">01</span>
                                        <span>Aspirasi masuk menerima kode referensi unik (`ASP-YYYY-XXXXX`).</span>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="font-mono text-xs font-bold text-[var(--ed-accent)]">02</span>
                                        <span>Sekretaris &amp; Pengurus Inti meninjau dan meneruskan ke Sekbid terkait.</span>
                                    </li>
                                    <li className="flex gap-3">
                                        <span className="font-mono text-xs font-bold text-[var(--ed-accent)]">03</span>
                                        <span>Hasil tindak lanjut dibahas dalam rapat koordinasi bersama Guru Pembina.</span>
                                    </li>
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
