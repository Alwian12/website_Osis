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
    return (
        <PublicLayout>
            <Head title="Profil OSIS & AD/ART" />

            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#CFD8E2] bg-white p-2.5 shadow-soft">
                        <img src="/images/logo-osis.png" alt="Logo OSIS" className="h-full w-full object-contain" />
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                            Profil Resmi Organisasi
                        </p>
                        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#26354B]">
                            {profile?.organization_name || 'OSIS SMK Negeri 1 Air Putih'}
                        </h1>
                        {profile?.tagline && <p className="mt-1.5 text-sm text-[#34465B]">{profile.tagline}</p>}
                    </div>
                </div>

                <div className="space-y-6">
                    <Card className="p-6 sm:p-8">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-[#26354B]">
                            <BookOpen className="h-5 w-5 text-sage-600" /> Tentang & Sejarah OSIS
                        </h2>
                        {profile?.about && (
                            <p className="mt-3 text-sm leading-relaxed text-[#34465B]">{profile.about}</p>
                        )}
                        {profile?.history && (
                            <div className="mt-4 whitespace-pre-line border-t border-[#DCE3EA] pt-4 text-sm leading-relaxed text-[#34465B]">
                                {profile.history}
                            </div>
                        )}
                    </Card>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <Card className="border-sage-200/80 bg-sage-50/40 p-6">
                            <h2 className="flex items-center gap-2 text-base font-bold text-sage-900">
                                <Target className="h-4.5 w-4.5 text-sage-700" /> Visi
                            </h2>
                            <p className="mt-3 text-sm leading-relaxed text-[#26354B]">{profile?.vision || '-'}</p>
                        </Card>
                        <Card className="p-6">
                            <h2 className="flex items-center gap-2 text-base font-bold text-[#26354B]">
                                <ShieldCheck className="h-4.5 w-4.5 text-sage-600" /> Misi
                            </h2>
                            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#34465B]">
                                {profile?.mission || '-'}
                            </div>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <Card className="p-6">
                            <h3 className="text-sm font-bold uppercase tracking-wide text-sage-700">Tujuan Organisasi</h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#34465B]">{profile?.objectives || '-'}</p>
                        </Card>
                        <Card className="p-6">
                            <h3 className="text-sm font-bold uppercase tracking-wide text-sage-700">Tugas & Fungsi</h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#34465B]">
                                {profile?.duties_functions || '-'}
                            </p>
                        </Card>
                    </div>

                    <Card className="p-6 sm:p-8">
                        <h2 className="text-lg font-bold text-[#26354B]">Informasi AD / ART OSIS</h2>
                        <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#34465B]">
                            {profile?.ad_art_summary || 'Ringkasan AD/ART akan ditampilkan di sini.'}
                        </div>

                        {adArtDocs.length > 0 && (
                            <div className="mt-6 space-y-2 border-t border-[#DCE3EA] pt-5">
                                <p className="text-xs font-bold uppercase text-[#718096]">Dokumen AD/ART Publik</p>
                                {adArtDocs.map((doc) => (
                                    <div
                                        key={doc.id}
                                        className="flex items-center justify-between rounded-xl bg-[#E7ECF1] px-4 py-3"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <FileText className="h-4 w-4 text-sage-600" />
                                            <div>
                                                <p className="text-sm font-semibold text-[#26354B]">{doc.title}</p>
                                                <p className="text-xs text-[#718096]">{doc.original_filename}</p>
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

