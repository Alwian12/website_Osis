import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { MapPin, Mail, Phone, Globe, AlertCircle, ExternalLink, MessageCircle } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/primitives';

function toUrl(value: string, prefix: string): string {
    const trimmed = value.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `${prefix}${trimmed.replace(/^@/, '')}`;
}

export default function PublicContact({
    profile,
}: {
    profile?: {
        school_name?: string;
        organization_name?: string;
        address?: string | null;
        email?: string | null;
        phone?: string | null;
        instagram?: string | null;
        youtube?: string | null;
        tiktok?: string | null;
        website?: string | null;
    } | null;
}) {
    const schoolAddress = profile?.address || 'SMK Negeri 1 Air Putih, Kabupaten Batu Bara, Sumatera Utara';
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(schoolAddress)}`;
    const cleanPhone = profile?.phone ? profile.phone.replace(/[^0-9+]/g, '') : '';
    const waPhone = cleanPhone.startsWith('0') ? `62${cleanPhone.slice(1)}` : cleanPhone.replace(/^\+/, '');

    return (
        <PublicLayout>
            <Head title="Kontak OSIS" />

            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#607D9B]">Hubungi Kami</p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        Kontak &amp; Informasi Sekolah
                    </h1>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card className="space-y-4 p-6">
                        <h2 className="text-base font-extrabold text-[#26354B]">
                            {profile?.organization_name || 'OSIS SMK Negeri 1 Air Putih'}
                        </h2>
                        <div className="space-y-3 text-sm text-[#34465B]">
                            <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-start gap-2.5 rounded-xl p-2 -mx-2 transition hover:bg-[#DCE3EA]/60"
                            >
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#607D9B]" />
                                <span className="flex-1">{schoolAddress}</span>
                                <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#718096]" />
                            </a>

                            {profile?.email && (
                                <a
                                    href={`mailto:${profile.email}`}
                                    className="flex items-center gap-2.5 rounded-xl p-2 -mx-2 transition hover:bg-[#DCE3EA]/60"
                                >
                                    <Mail className="h-4 w-4 shrink-0 text-[#607D9B]" />
                                    <span className="font-medium text-[#26354B] underline decoration-[#607D9B]/40">
                                        {profile.email}
                                    </span>
                                </a>
                            )}

                            {profile?.phone && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <a
                                        href={`tel:${cleanPhone}`}
                                        className="inline-flex items-center gap-2 rounded-xl border border-[#C9D3DE] bg-white px-3 py-2 text-xs font-semibold text-[#26354B] transition hover:bg-[#E7ECF1]"
                                    >
                                        <Phone className="h-3.5 w-3.5 text-[#607D9B]" />
                                        {profile.phone}
                                    </a>
                                    {waPhone && (
                                        <a
                                            href={`https://wa.me/${waPhone}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                                        >
                                            <MessageCircle className="h-3.5 w-3.5" />
                                            Chat WhatsApp
                                        </a>
                                    )}
                                </div>
                            )}

                            <div className="flex flex-wrap gap-2 border-t border-[#DCE3EA] pt-3">
                                {profile?.instagram && (
                                    <a
                                        href={toUrl(profile.instagram, 'https://instagram.com/')}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCE3EA] px-3 py-1.5 text-xs font-semibold text-[#26354B] transition hover:bg-[#607D9B] hover:text-[#F7F8FA]"
                                    >
                                        <Globe className="h-3.5 w-3.5" /> Instagram
                                    </a>
                                )}
                                {profile?.youtube && (
                                    <a
                                        href={toUrl(profile.youtube, 'https://youtube.com/@')}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCE3EA] px-3 py-1.5 text-xs font-semibold text-[#26354B] transition hover:bg-[#607D9B] hover:text-[#F7F8FA]"
                                    >
                                        <Globe className="h-3.5 w-3.5" /> YouTube
                                    </a>
                                )}
                                {profile?.tiktok && (
                                    <a
                                        href={toUrl(profile.tiktok, 'https://tiktok.com/@')}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCE3EA] px-3 py-1.5 text-xs font-semibold text-[#26354B] transition hover:bg-[#607D9B] hover:text-[#F7F8FA]"
                                    >
                                        <Globe className="h-3.5 w-3.5" /> TikTok
                                    </a>
                                )}
                                {profile?.website && (
                                    <a
                                        href={toUrl(profile.website, 'https://')}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#DCE3EA] px-3 py-1.5 text-xs font-semibold text-[#26354B] transition hover:bg-[#607D9B] hover:text-[#F7F8FA]"
                                    >
                                        <ExternalLink className="h-3.5 w-3.5" /> Website Sekolah
                                    </a>
                                )}
                            </div>
                        </div>
                    </Card>

                    <div className="flex flex-col justify-between rounded-xl border border-[#2A3036] bg-[#161B22] p-6 text-[#F3F4F1] shadow-card">
                        <div>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4C430]/15 text-[#F4C430]">
                                <AlertCircle className="h-5 w-5" />
                            </div>
                            <h2 className="mt-4 text-base font-extrabold text-[#F3F4F1]">
                                Perlu Melaporkan Kesalahan Data Lomba?
                            </h2>
                            <p className="mt-2 text-xs leading-relaxed text-[#A1A8AE]">
                                Gunakan formulir resmi Lapor Kesalahan Data agar Sekretaris OSIS dapat segera memeriksa
                                dan memperbarui data kelas atau peserta kamu tanpa harus login.
                            </p>
                        </div>
                        <Link
                            href="/lapor-kesalahan"
                            className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-[#F4C430] px-4 text-xs font-bold text-[#0B0D0E] transition hover:bg-[#E5B520]"
                        >
                            Buka Form Laporan Kesalahan
                        </Link>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}
