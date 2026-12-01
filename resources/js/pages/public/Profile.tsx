import React from 'react';
import { Head } from '@inertiajs/react';
import { Download, FileText, Target, BookOpen, ShieldCheck } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/primitives';

interface ProfileData {
    school_name: string;
    organization_name: string;
    tagline?: string | null;
    about?: string | null;
    history?: string | null;
    vision?: string | null;
    mission?: string | null;
    objectives?: string | null;
    duties_functions?: string | null;
    ad_art_summary?: string | null;
}

export default function PublicProfile({
    profile,
    adArtDocs = [],
}: {
    profile?: ProfileData | null;
    adArtDocs?: Array<{ id: number; title: string; description?: string | null; original_filename: string }>;
}) {
    const missionItems = (profile?.mission || '')
        .split(/\r?\n/)
        .map((line) => line.replace(/^\d+[\.\)]\s*/, '').trim())
        .filter(Boolean);

    const visionText =
        profile?.vision ||
        'Mewujudkan OSIS yang aktif, kreatif, inovatif, dan bertanggung jawab dalam membangun lingkungan sekolah yang berkarakter, harmonis, serta berprestasi.';

    return (
        <PublicLayout>
            <Head title="Profil OSIS & AD/ART" />

            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[var(--ed-border)] bg-white p-2.5 shadow-soft">
                        <img src="/images/logo-osis.png" alt="Logo OSIS" className="h-full w-full object-contain" />
                    </div>
                    <div>
                        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ed-accent)]">
                            Profil Resmi Organisasi
                        </p>
                        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ed-text)]">
                            {profile?.organization_name || 'OSIS SMK Negeri 1 Air Putih'}
                        </h1>
                        {profile?.tagline && <p className="mt-1.5 text-sm text-[var(--ed-text-2)]">{profile.tagline}</p>}
                    </div>
                </div>

                <div className="space-y-6">
                    <Card className="p-6 sm:p-8">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--ed-text)]">
                            <BookOpen className="h-5 w-5 text-[var(--ed-accent)]" /> Tentang &amp; Sejarah OSIS
                        </h2>
                        {profile?.about && (
                            <p className="mt-3 text-sm leading-relaxed text-[var(--ed-text-2)]">{profile.about}</p>
                        )}
                        {profile?.history && (
                            <div className="mt-4 whitespace-pre-line border-t border-[var(--ed-border)] pt-4 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                {profile.history}
                            </div>
                        )}
                    </Card>

                    {/* Kartu Visi & Misi Resmi */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F246B] via-[#102057] to-[#2B1740] p-7 text-white shadow-soft md:col-span-5 sm:p-8">
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#F4C430] px-4 py-1 text-xs font-extrabold uppercase tracking-[0.22em] text-[#0E1B3D]">
                                <Target className="h-3.5 w-3.5" /> VISI
                            </div>
                            <div
                                aria-hidden="true"
                                className="mt-3 font-serif text-5xl font-black leading-none text-[#F4C430]"
                            >
                                “
                            </div>
                            <p className="mt-2 text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
                                {visionText.includes('aktif, kreatif, inovatif, dan bertanggung jawab') ? (
                                    <>
                                        {visionText.split('aktif, kreatif, inovatif, dan bertanggung jawab')[0]}
                                        <span className="text-[#F4C430]">
                                            aktif, kreatif, inovatif, dan bertanggung jawab
                                        </span>
                                        {visionText.split('aktif, kreatif, inovatif, dan bertanggung jawab')[1]}”
                                    </>
                                ) : (
                                    <>{visionText}”</>
                                )}
                            </p>
                        </div>

                        <Card className="p-6 md:col-span-7 sm:p-8">
                            <div className="inline-flex items-center gap-2 rounded-full bg-[#D92D20] px-4 py-1 text-xs font-extrabold uppercase tracking-[0.22em] text-white">
                                <ShieldCheck className="h-3.5 w-3.5" /> MISI
                            </div>

                            {missionItems.length > 0 ? (
                                <ol className="mt-5 divide-y divide-[var(--ed-border)]">
                                    {missionItems.map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                                            <span className="font-mono text-2xl font-extrabold leading-none text-[#D92D20] dark:text-[#F87171]">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <p className="text-sm font-medium leading-relaxed text-[var(--ed-text)]">
                                                {item}
                                            </p>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[var(--ed-text-2)]">
                                    {profile?.mission || '-'}
                                </div>
                            )}
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <Card className="p-6">
                            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ed-accent)]">
                                Tujuan Organisasi
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                {profile?.objectives || '-'}
                            </p>
                        </Card>
                        <Card className="p-6">
                            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ed-accent)]">
                                Tugas &amp; Fungsi
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                {profile?.duties_functions || '-'}
                            </p>
                        </Card>
                    </div>

                    <Card className="p-6 sm:p-8">
                        <h2 className="text-lg font-bold text-[var(--ed-text)]">Informasi AD / ART OSIS</h2>
                        <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--ed-text-2)]">
                            {profile?.ad_art_summary || 'Ringkasan AD/ART akan ditampilkan di sini.'}
                        </div>

                        {adArtDocs.length > 0 && (
                            <div className="mt-6 space-y-2 border-t border-[var(--ed-border)] pt-5">
                                <p className="text-xs font-bold uppercase text-[var(--ed-muted)]">Dokumen AD/ART Publik</p>
                                {adArtDocs.map((doc) => (
                                    <div
                                        key={doc.id}
                                        className="flex items-center justify-between rounded-xl border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-4 py-3"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <FileText className="h-4 w-4 text-[var(--ed-accent)]" />
                                            <div>
                                                <p className="text-sm font-semibold text-[var(--ed-text)]">{doc.title}</p>
                                                <p className="text-xs text-[var(--ed-muted)]">{doc.original_filename}</p>
                                            </div>
                                        </div>
                                        <a
                                            href={`/dokumen/${doc.id}/unduh`}
                                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-sage-600 px-3 text-xs font-semibold text-white hover:bg-sage-700"
                                        >
                                            <Download className="h-3.5 w-3.5" /> Unduh
                                        </a>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </PublicLayout>
    );
}

