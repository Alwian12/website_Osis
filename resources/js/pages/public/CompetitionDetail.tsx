import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Calendar, MapPin, Users, Clock, AlertCircle, Send, CheckCircle2 } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, FieldError, Input, Label, Select, Textarea } from '@/components/ui/primitives';
import { ShareButtons } from '@/components/ShareButtons';
import { StatusBadge } from '@/components/StatusBadge';
import { AnnouncementItem, CompetitionItem, ParticipantItem, SharedPageProps } from '@/types';
import { formatDate, formatDateTime, storageUrl } from '@/lib/utils';

export default function PublicCompetitionDetail({
    competition,
    participants,
    totalRegistered = 0,
    classes = [],
    lastUpdated,
    relatedAnnouncements,
}: {
    competition: CompetitionItem & { max_entries_per_class?: number | null };
    participants: ParticipantItem[];
    totalRegistered?: number;
    classes?: Array<{ id: number; name: string }>;
    lastUpdated?: string | null;
    relatedAnnouncements: AnnouncementItem[];
}) {
    const { props } = usePage<SharedPageProps>();
    const period = competition.latestRegistrationPeriod || competition.latest_registration_period;
    const poster = storageUrl(competition.poster);
    const effectiveQuota = period?.quota ?? competition.quota;
    const isRegistrationOpen =
        period?.effective_status === 'open' && (effectiveQuota <= 0 || totalRegistered < effectiveQuota);

    const form = useForm({
        full_name: '',
        school_class_id: classes[0] ? String(classes[0].id) : '',
        class: '',
        team_name: '',
        members: '',
        contact_phone: '',
    });

    const submitRegistration = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(`/lomba/${competition.slug}/daftar`, {
            preserveScroll: true,
            onSuccess: () => form.reset('full_name', 'team_name', 'members', 'contact_phone'),
        });
    };

    return (
        <PublicLayout>
            <Head title={competition.name} />

            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <Link
                    href="/lomba"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34465B] hover:text-sage-700"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Lomba
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8">
                        <Card className="p-6 sm:p-8">
                            <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge status={competition.competition_type} />
                                <StatusBadge status={period?.effective_status || 'unavailable'} />
                                <span className="rounded-full bg-[#E7ECF1] px-2.5 py-0.5 text-xs font-medium text-[#34465B]">
                                    {competition.event?.name}
                                </span>
                            </div>

                            <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[var(--ed-text)]">
                                {competition.name}
                            </h1>

                            <ShareButtons title={`Lomba ${competition.name}`} className="mt-3" />

                            {poster && (
                                <img
                                    src={poster}
                                    alt={competition.name}
                                    className="mt-5 max-h-[340px] w-full rounded-2xl border border-[#DCE3EA] object-cover"
                                />
                            )}

                            {competition.description && (
                                <p className="mt-3 text-sm leading-relaxed text-[#34465B]">
                                    {competition.description}
                                </p>
                            )}

                            <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl bg-[#E7ECF1] p-4 sm:grid-cols-3">
                                <div>
                                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#718096]">
                                        <Calendar className="h-3.5 w-3.5 text-sage-600" /> Jadwal
                                    </p>
                                    <p className="mt-1 text-xs font-semibold text-[#26354B]">
                                        {competition.schedule || 'Menunggu pengumuman'}
                                    </p>
                                </div>
                                <div>
                                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#718096]">
                                        <MapPin className="h-3.5 w-3.5 text-sage-600" /> Lokasi
                                    </p>
                                    <p className="mt-1 text-xs font-semibold text-[#26354B]">
                                        {competition.location || '-'}
                                    </p>
                                </div>
                                <div>
                                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#718096]">
                                        <Users className="h-3.5 w-3.5 text-sage-600" /> Kuota
                                    </p>
                                    <p className="tabular-nums mt-1 text-xs font-semibold text-[#26354B]">
                                        {participants.length} / {period?.quota ?? competition.quota} tercatat
                                    </p>
                                </div>
                            </div>

                            {competition.rules && (
                                <div className="mt-7">
                                    <h2 className="text-base font-bold text-[#26354B]">Peraturan Perlombaan</h2>
                                    <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#34465B]">
                                        {competition.rules}
                                    </div>
                                </div>
                            )}

                            {competition.requirements && (
                                <div className="mt-7 border-t border-[#DCE3EA] pt-6">
                                    <h2 className="text-base font-bold text-[#26354B]">Persyaratan Peserta</h2>
                                    <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#34465B]">
                                        {competition.requirements}
                                    </div>
                                </div>
                            )}
                        </Card>

                        {/* Public Participant List for this Competition */}
                        <Card className="overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EA] px-6 py-4">
                                <div>
                                    <h2 className="text-base font-bold text-[#26354B]">
                                        Daftar Peserta Tercatat ({participants.length})
                                    </h2>
                                    <p className="text-xs text-[#718096]">
                                        Pembaruan terakhir: {lastUpdated ? formatDateTime(lastUpdated) : 'Belum ada data'}
                                    </p>
                                </div>
                                <Link
                                    href="/lapor-kesalahan"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline"
                                >
                                    <AlertCircle className="h-3.5 w-3.5" /> Lapor kesalahan data
                                </Link>
                            </div>

                            {participants.length === 0 ? (
                                <p className="px-6 py-10 text-center text-sm text-[#718096]">
                                    Belum ada peserta yang dipublikasikan untuk cabang lomba ini.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                            <tr>
                                                <th className="w-14 px-6 py-3">No.</th>
                                                <th className="px-6 py-3">Nama Peserta</th>
                                                <th className="px-6 py-3">Kelas</th>
                                                {competition.competition_type === 'team' && (
                                                    <th className="px-6 py-3">Nama Tim</th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#DCE3EA]">
                                            {participants.map((p, idx) => (
                                                <tr key={p.id}>
                                                    <td className="tabular-nums px-6 py-3 text-xs text-[#718096]">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="px-6 py-3 font-semibold text-[#26354B]">
                                                        {p.full_name}
                                                    </td>
                                                    <td className="px-6 py-3 text-xs font-medium text-[#34465B]">
                                                        {p.class}
                                                    </td>
                                                    {competition.competition_type === 'team' && (
                                                        <td className="px-6 py-3 text-xs text-[#34465B]">
                                                            {p.team_name || '-'}
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </Card>
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-6 lg:col-span-4">
                        <Card className="p-6">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-[#26354B]">
                                <Clock className="h-4 w-4 text-sage-600" /> Periode Pendaftaran
                            </h3>
                            <div className="mt-3">
                                <StatusBadge status={period?.effective_status || 'unavailable'} />
                            </div>
                            {period ? (
                                <div className="mt-4 space-y-2 text-xs text-[#34465B]">
                                    <p>
                                        <span className="text-[#718096]">Mulai:</span>{' '}
                                        <strong className="text-[#26354B]">{formatDateTime(period.start_at)}</strong>
                                    </p>
                                    <p>
                                        <span className="text-[#718096]">Berakhir:</span>{' '}
                                        <strong className="text-[#26354B]">{formatDateTime(period.end_at)}</strong>
                                    </p>
                                </div>
                            ) : (
                                <p className="mt-3 text-xs text-[#718096]">Jadwal pendaftaran belum ditetapkan.</p>
                            )}
                            <p className="mt-4 rounded-xl bg-sage-50 p-3 text-xs leading-relaxed text-sage-900">
                                {isRegistrationOpen
                                    ? 'Pendaftaran online sedang dibuka! Isi formulir di bawah ini, lalu data akan diverifikasi oleh Sekretaris OSIS.'
                                    : 'Pendaftaran melalui formulir online saat ini belum dibuka atau kuota sudah terpenuhi. Hubungi Sekretaris OSIS untuk informasi lanjutan.'}
                            </p>
                        </Card>

                        {/* Online Self-Registration Form (when period is open) */}
                        {isRegistrationOpen && (
                            <Card className="p-6">
                                <h3 className="flex items-center gap-2 text-sm font-bold text-[#26354B]">
                                    <Send className="h-4 w-4 text-sage-600" /> Daftar Lomba Online
                                </h3>
                                <p className="mt-1 text-xs text-[#718096]">
                                    Sisa kuota: <strong className="text-[#26354B]">{Math.max(0, effectiveQuota - totalRegistered)}</strong> dari {effectiveQuota}
                                    {competition.max_entries_per_class
                                        ? ` • Maks. ${competition.max_entries_per_class} entri/kelas`
                                        : ''}
                                </p>

                                {props.flash?.success && (
                                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                        <span>{props.flash.success}</span>
                                    </div>
                                )}

                                {props.flash?.error && (
                                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                                        {props.flash.error}
                                    </div>
                                )}

                                <form onSubmit={submitRegistration} className="mt-4 space-y-3">
                                    <div>
                                        <Label>
                                            {competition.competition_type === 'team'
                                                ? 'Nama Kapten / Perwakilan'
                                                : 'Nama Lengkap Peserta'}
                                        </Label>
                                        <Input
                                            value={form.data.full_name}
                                            onChange={(e) => form.setData('full_name', e.target.value)}
                                            placeholder="Masukkan nama lengkap"
                                            required
                                        />
                                        <FieldError message={form.errors.full_name} />
                                    </div>

                                    <div>
                                        <Label>Kelas</Label>
                                        {classes.length > 0 ? (
                                            <Select
                                                value={form.data.school_class_id}
                                                onChange={(e) => form.setData('school_class_id', e.target.value)}
                                                required
                                            >
                                                {classes.map((c) => (
                                                    <option key={c.id} value={String(c.id)}>
                                                        {c.name}
                                                    </option>
                                                ))}
                                            </Select>
                                        ) : (
                                            <Input
                                                value={form.data.class}
                                                onChange={(e) => form.setData('class', e.target.value)}
                                                placeholder="Contoh: XI RPL 1"
                                                required
                                            />
                                        )}
                                        <FieldError message={form.errors.school_class_id || form.errors.class} />
                                    </div>

                                    {competition.competition_type === 'team' && (
                                        <>
                                            <div>
                                                <Label>Nama Tim</Label>
                                                <Input
                                                    value={form.data.team_name}
                                                    onChange={(e) => form.setData('team_name', e.target.value)}
                                                    placeholder="Contoh: Garuda XI RPL 1"
                                                    required
                                                />
                                                <FieldError message={form.errors.team_name} />
                                            </div>
                                            <div>
                                                <Label>Daftar Nama Anggota Tim</Label>
                                                <Textarea
                                                    rows={2}
                                                    value={form.data.members}
                                                    onChange={(e) => form.setData('members', e.target.value)}
                                                    placeholder="Pisahkan dengan koma, misal: Andi, Bima, Candra..."
                                                />
                                            </div>
                                        </>
                                    )}

                                    <div>
                                        <Label>No. WhatsApp / Kontak (Opsional)</Label>
                                        <Input
                                            value={form.data.contact_phone}
                                            onChange={(e) => form.setData('contact_phone', e.target.value)}
                                            placeholder="08xxxxxxxxxx (hanya untuk panitia OSIS)"
                                        />
                                    </div>

                                    <Button type="submit" className="w-full" disabled={form.processing}>
                                        <Send className="h-3.5 w-3.5" />
                                        {form.processing ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran'}
                                    </Button>
                                </form>
                            </Card>
                        )}

                        {relatedAnnouncements.length > 0 && (
                            <Card className="p-6">
                                <h3 className="text-sm font-bold text-[#26354B]">Pengumuman Terkait</h3>
                                <div className="mt-3 space-y-3">
                                    {relatedAnnouncements.map((a) => (
                                        <Link
                                            key={a.id}
                                            href={`/pengumuman/${a.slug}`}
                                            className="block rounded-xl bg-[#E7ECF1] p-3 transition hover:bg-sage-50"
                                        >
                                            <p className="text-xs font-semibold text-[#26354B]">{a.title}</p>
                                            <p className="mt-1 text-[11px] text-[#718096]">
                                                {formatDate(a.published_at)}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            </Card>
                        )}
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}

