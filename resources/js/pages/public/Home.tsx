import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ArrowRight,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    Maximize2,
    MessageSquarePlus,
    Trophy,
    X,
} from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { AnimatedCounter, Reveal } from '@/components/shared/MotionPrimitives';
import { AnnouncementItem, EventItem } from '@/types';
import { formatDate, storageUrl } from '@/lib/utils';

interface HeroSlide {
    id: string;
    badge: string;
    title: string;
    subtitle: string;
    date?: string | null;
    image?: string | null;
    href: string;
    cta: string;
}

interface CoreOfficer {
    id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    photo?: string | null;
}

interface DivisionSummary {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    officers_count: number;
    work_programs_count: number;
}

interface GalleryPreview {
    id: number;
    title: string;
    category: string;
    description?: string | null;
    image_path: string;
    activity_date?: string | null;
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'OS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function PublicHome({
    profile,
    featuredPrograms = [],
    activeEvents = [],
    latestArticles = [],
    latestAnnouncements = [],
    latestGalleries = [],
    coreOfficers = [],
    divisions = [],
    summary,
}: {
    profile?: {
        school_name?: string;
        organization_name?: string;
        tagline?: string | null;
        about?: string | null;
        vision?: string | null;
        mission?: string | null;
    } | null;
    featuredPrograms?: Array<{
        id: number;
        name: string;
        description?: string | null;
        progress_percent: number;
        status?: string;
        target_date?: string | null;
        division?: { name: string } | null;
    }>;
    activeEvents?: EventItem[];
    latestArticles?: Array<{
        id: number;
        title: string;
        slug: string;
        category: string;
        excerpt?: string | null;
        cover_image?: string | null;
        published_at?: string | null;
    }>;
    latestAnnouncements?: AnnouncementItem[];
    latestGalleries?: GalleryPreview[];
    coreOfficers?: CoreOfficer[];
    divisions?: DivisionSummary[];
    summary: {
        programs_count?: number;
        officers_count?: number;
        events_count: number;
        competitions_count: number;
        public_participants_count: number;
        announcements_count: number;
        documents_count?: number;
    };
}) {
    const primaryEvent = activeEvents[0];

    const slides = useMemo<HeroSlide[]>(() => {
        const items: HeroSlide[] = [];

        latestGalleries.slice(0, 4).forEach((g) => {
            items.push({
                id: `gallery-${g.id}`,
                badge: g.category || 'DOKUMENTASI KEGIATAN',
                title: g.title,
                subtitle: g.description || 'Dokumentasi kegiatan resmi OSIS SMK Negeri 1 Air Putih.',
                date: g.activity_date,
                image: storageUrl(g.image_path),
                href: '/dokumentasi',
                cta: 'Buka Galeri',
            });
        });

        activeEvents.slice(0, 2).forEach((ev) => {
            items.push({
                id: `event-${ev.id}`,
                badge: `AGENDA ${ev.period_year}`,
                title: ev.name,
                subtitle: ev.description || 'Agenda perlombaan & kegiatan resmi OSIS SMK Negeri 1 Air Putih.',
                date: ev.start_date,
                image: storageUrl(ev.poster),
                href: '/lomba',
                cta: 'Lihat Lomba',
            });
        });

        latestArticles.slice(0, 2).forEach((art) => {
            items.push({
                id: `article-${art.id}`,
                badge: art.category || 'BERITA OSIS',
                title: art.title,
                subtitle: art.excerpt || 'Liputan kegiatan dan prestasi siswa SMK Negeri 1 Air Putih.',
                date: art.published_at,
                image: storageUrl(art.cover_image),
                href: `/berita/${art.slug}`,
                cta: 'Baca Liputan',
            });
        });

        if (items.length === 0) {
            items.push({
                id: 'fallback-osis',
                badge: 'KABINET 2026 / 2027',
                title: 'OSIS SMK Negeri 1 Air Putih',
                subtitle: 'Unggah dokumentasi kegiatan di dashboard agar tampil sebagai sorotan visual utama.',
                image: null,
                href: '/profil',
                cta: 'Tentang OSIS',
            });
        }

        return items;
    }, [latestGalleries, activeEvents, latestArticles]);

    const [slideIdx, setSlideIdx] = useState(0);
    const [paused, setPaused] = useState(false);
    const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

    useEffect(() => {
        if (slides.length <= 1 || paused) return;
        const timer = window.setInterval(() => {
            setSlideIdx((prev) => (prev + 1) % slides.length);
        }, 6000);
        return () => window.clearInterval(timer);
    }, [slides.length, paused]);

    useEffect(() => {
        if (lightboxIdx === null || latestGalleries.length === 0) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightboxIdx(null);
            if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? null : (i + 1) % latestGalleries.length));
            if (e.key === 'ArrowLeft')
                setLightboxIdx((i) => (i === null ? null : (i - 1 + latestGalleries.length) % latestGalleries.length));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [lightboxIdx, latestGalleries.length]);

    const currentSlide = slides[slideIdx % slides.length];
    const goPrev = () => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
    const goNext = () => setSlideIdx((prev) => (prev + 1) % slides.length);
    const activeLightbox = lightboxIdx !== null ? latestGalleries[lightboxIdx] : null;

    const missionLines = useMemo(() => {
        if (!profile?.mission) return [];
        return profile.mission
            .split(/\r?\n/)
            .map((line) => line.replace(/^\d+[\.\)]\s*/, '').trim())
            .filter(Boolean);
    }, [profile?.mission]);

    return (
        <PublicLayout>
            <Head title="Beranda — OSIS SMK Negeri 1 Air Putih" />

            {/* =====================================================================
                HERO SECTION — Adaptif Light & Dark Swiss Editorial
               ===================================================================== */}
            <section className="bg-editorial-grid relative border-b border-[var(--ed-border)] bg-[var(--ed-bg)] pb-20 pt-10 sm:pb-24 sm:pt-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Baris Identitas Resmi Sekolah */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ed-border)] pb-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ed-muted)]">
                        <span className="inline-flex items-center gap-2 font-semibold text-[var(--ed-accent)]">
                            <span className="h-2 w-2 rounded-full bg-[#F4C430]" />
                            PORTAL RESMI • MASA BAKTI 2026/2027
                        </span>
                        <span className="hidden text-[var(--ed-text-2)] sm:inline">
                            {profile?.school_name || 'SMK NEGERI 1 AIR PUTIH'}
                        </span>
                        <span>KABUPATEN BATU BARA, SUMUT</span>
                    </div>

                    {/* Headline Besar Berkarakter OSIS SMKN 1 Air Putih */}
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className="mt-10 sm:mt-12"
                    >
                        <h1 className="font-display text-4xl font-bold uppercase leading-[0.98] tracking-[-0.035em] text-[var(--ed-text)] sm:text-6xl lg:text-[4.85rem]">
                            WADAH KARYA, <br className="hidden sm:inline" />
                            ASPIRASI &amp; <span className="text-[var(--ed-accent)]">PRESTASI.</span>
                        </h1>
                    </motion.div>

                    {/* Komposisi Asimetris 5 / 7 */}
                    <div className="mt-10 grid grid-cols-1 items-end gap-10 lg:mt-14 lg:grid-cols-12">
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, delay: 0.08 }}
                            className="flex flex-col justify-between lg:col-span-5"
                        >
                            <div>
                                <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ed-accent)]">
                                    {profile?.organization_name || 'OSIS SMK Negeri 1 Air Putih'}
                                </p>
                                <p className="mt-4 text-base leading-[1.7] text-[var(--ed-text-2)]">
                                    {profile?.about ||
                                        'Pusat informasi resmi Organisasi Siswa Intra Sekolah SMK Negeri 1 Air Putih — transparansi program kerja 6 seksi bidang, dokumentasi kegiatan, perlombaan antar kelas, dan ruang aspirasi seluruh siswa.'}
                                </p>

                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    <Link
                                        href="/program-kerja"
                                        className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-[#F4C430] px-5 font-mono text-xs font-bold uppercase tracking-wider text-[#0B0D0E] transition hover:bg-[#E5B520]"
                                    >
                                        Jelajahi Program Kerja
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                    <Link
                                        href="/struktur"
                                        className="inline-flex h-11 items-center gap-2 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface)] px-5 font-mono text-xs font-medium uppercase tracking-wider text-[var(--ed-text)] transition hover:border-[#F4C430]"
                                    >
                                        Kenali Pengurus
                                        <ArrowUpRight className="h-4 w-4 text-[var(--ed-accent)]" />
                                    </Link>
                                </div>
                            </div>

                            {/* Statistik Arsitektural OSIS */}
                            <div className="mt-12 grid grid-cols-2 border-t border-[var(--ed-border)]">
                                {[
                                    { code: '01', label: 'PENGURUS AKTIF', value: summary.officers_count ?? 51 },
                                    { code: '02', label: 'PROGRAM KERJA', value: summary.programs_count ?? 0 },
                                    { code: '03', label: 'CABANG LOMBA', value: summary.competitions_count },
                                    { code: '04', label: 'PENGUMUMAN', value: summary.announcements_count },
                                ].map((m, i) => (
                                    <div
                                        key={m.label}
                                        className={`border-b border-[var(--ed-border)] py-4 ${i % 2 === 0 ? 'border-r pr-4' : 'pl-5'}`}
                                    >
                                        <div className="flex items-baseline justify-between">
                                            <span className="font-mono text-[11px] text-[var(--ed-muted)]">{m.code}</span>
                                            <span className="font-display text-3xl font-bold tabular-nums text-[var(--ed-text)]">
                                                <AnimatedCounter value={m.value} />
                                            </span>
                                        </div>
                                        <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[var(--ed-steel)]">
                                            {m.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Sorotan Fotografi Kegiatan Asli Sekolah */}
                        <motion.div
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.12 }}
                            className="lg:col-span-7"
                            onMouseEnter={() => setPaused(true)}
                            onMouseLeave={() => setPaused(false)}
                        >
                            <div className="overflow-hidden rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] shadow-soft">
                                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#14171A]">
                                    <AnimatePresence mode="wait">
                                        <motion.div
                                            key={currentSlide.id}
                                            initial={{ opacity: 0, scale: 1.03 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.45 }}
                                            className="absolute inset-0"
                                        >
                                            {currentSlide.image ? (
                                                <img
                                                    src={currentSlide.image}
                                                    alt={currentSlide.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full flex-col items-center justify-center bg-[#14171A] p-8 text-center">
                                                    <img
                                                        src="/images/logo-osis.png"
                                                        alt="OSIS SMK Negeri 1 Air Putih"
                                                        className="h-24 w-24 object-contain opacity-80"
                                                    />
                                                    <p className="mt-4 font-mono text-xs uppercase tracking-widest text-[#F4C430]">
                                                        DOKUMENTASI RESMI OSIS SMKN 1 AIR PUTIH
                                                    </p>
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/75 via-transparent to-transparent" />
                                        </motion.div>
                                    </AnimatePresence>

                                    {slides.length > 1 && (
                                        <div className="absolute right-3 top-3 z-10 flex items-center overflow-hidden rounded-[6px] border border-white/20 bg-[#0B0D0E]/80">
                                            <button
                                                type="button"
                                                onClick={goPrev}
                                                aria-label="Slide sebelumnya"
                                                className="flex h-9 w-9 items-center justify-center border-r border-white/15 text-white transition hover:bg-white/15 hover:text-[#F4C430]"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={goNext}
                                                aria-label="Slide berikutnya"
                                                className="flex h-9 w-9 items-center justify-center text-white transition hover:bg-white/15 hover:text-[#F4C430]"
                                            >
                                                <ChevronRight className="h-4 w-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col justify-between gap-4 border-t border-[var(--ed-border)] bg-[var(--ed-surface)] p-5 sm:flex-row sm:items-end">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
                                            <span className="font-semibold text-[var(--ed-accent)]">{currentSlide.badge}</span>
                                            {currentSlide.date && (
                                                <span className="text-[var(--ed-muted)]">/ {formatDate(currentSlide.date)}</span>
                                            )}
                                        </div>
                                        <h2 className="font-display mt-1.5 line-clamp-1 text-xl font-bold text-[var(--ed-text)]">
                                            {currentSlide.title}
                                        </h2>
                                        <p className="mt-1 line-clamp-1 text-xs text-[var(--ed-text-2)]">
                                            {currentSlide.subtitle}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                                        <span className="font-mono text-xs text-[var(--ed-muted)]">
                                            {String((slideIdx % slides.length) + 1).padStart(2, '0')} /{' '}
                                            {String(slides.length).padStart(2, '0')}
                                        </span>
                                        <Link
                                            href={currentSlide.href}
                                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ed-text)] transition hover:text-[var(--ed-accent)]"
                                        >
                                            {currentSlide.cta} <ArrowUpRight className="h-3.5 w-3.5" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* =====================================================================
                01 / TENTANG OSIS
               ===================================================================== */}
            <section className="border-b border-[var(--ed-border)] bg-[var(--ed-surface)] py-20 sm:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal>
                        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                            <div className="lg:col-span-4">
                                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                    01 // TENTANG OSIS
                                </span>
                                <h2 className="font-display mt-3 text-3xl font-bold leading-tight text-[var(--ed-text)] sm:text-5xl">
                                    Pelajar Vokasi yang Berintegritas.
                                </h2>
                                <p className="mt-4 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                    {profile?.tagline ||
                                        'Aktif, Kreatif, Berkarakter, dan Berprestasi — menggerakkan kolaborasi seluruh jurusan di SMK Negeri 1 Air Putih.'}
                                </p>
                                <Link
                                    href="/profil"
                                    className="mt-7 inline-flex items-center gap-2 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[var(--ed-text)] transition hover:border-[#F4C430] hover:text-[var(--ed-accent)]"
                                >
                                    Profil, Sejarah &amp; AD/ART <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>

                            <div className="space-y-8 lg:col-span-8 lg:border-l lg:border-[var(--ed-border)] lg:pl-12">
                                <div>
                                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--ed-steel)]">
                                        VISI ORGANISASI
                                    </p>
                                    <blockquote className="font-display mt-3 text-2xl font-medium leading-snug text-[var(--ed-text)] sm:text-3xl">
                                        “{profile?.vision ||
                                            'Mewujudkan OSIS SMK Negeri 1 Air Putih sebagai organisasi pelajar yang berintegritas, inklusif, inovatif, dan berdampak nyata bagi seluruh warga sekolah.'}”
                                    </blockquote>
                                </div>

                                {missionLines.length > 0 && (
                                    <div className="border-t border-[var(--ed-border)] pt-7">
                                        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--ed-steel)]">
                                            MISI STRATEGIS
                                        </p>
                                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {missionLines.slice(0, 4).map((line, i) => (
                                                <div
                                                    key={i}
                                                    className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-bg)] p-4"
                                                >
                                                    <span className="font-mono text-[11px] font-semibold text-[var(--ed-accent)]">
                                                        MISI 0{i + 1}
                                                    </span>
                                                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ed-text-2)]">
                                                        {line}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* =====================================================================
                02 / PROGRAM KERJA
               ===================================================================== */}
            <section className="border-b border-[var(--ed-border)] bg-[var(--ed-bg)] py-20 sm:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                02 // PROGRAM KERJA
                            </span>
                            <h2 className="font-display mt-2 text-3xl font-bold text-[var(--ed-text)] sm:text-5xl">
                                Agenda Kerja &amp; Realisasi
                            </h2>
                        </div>
                        <Link
                            href="/program-kerja"
                            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--ed-text-2)] transition hover:text-[var(--ed-accent)]"
                        >
                            Semua Program Kerja <ArrowRight className="h-4 w-4 text-[var(--ed-accent)]" />
                        </Link>
                    </div>

                    <div className="divide-y divide-[var(--ed-border)] border-y border-[var(--ed-border)]">
                        {featuredPrograms.length === 0 ? (
                            <p className="py-10 text-sm text-[var(--ed-muted)]">Belum ada program kerja yang dipublikasikan.</p>
                        ) : (
                            featuredPrograms.slice(0, 4).map((p, idx) => (
                                <Reveal key={p.id} delay={idx * 0.04}>
                                    <div className="grid grid-cols-1 items-center gap-6 py-7 transition-colors hover:bg-[var(--ed-surface)] sm:px-4 lg:grid-cols-12">
                                        <div className="flex items-start gap-6 lg:col-span-7">
                                            <span className="font-mono text-lg font-semibold text-[var(--ed-accent)]">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <div>
                                                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--ed-steel)]">
                                                    <span>{p.division?.name || 'PROGRAM OSIS'}</span>
                                                    {p.target_date && (
                                                        <span className="text-[var(--ed-muted)]">
                                                            • {formatDate(p.target_date)}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="font-display mt-1.5 text-xl font-bold text-[var(--ed-text)] sm:text-2xl">
                                                    {p.name}
                                                </h3>
                                                {p.description && (
                                                    <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[var(--ed-text-2)]">
                                                        {p.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="lg:col-span-5">
                                            <div className="flex items-baseline justify-between">
                                                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ed-muted)]">
                                                    REALISASI
                                                </span>
                                                <span className="font-mono text-lg font-semibold tabular-nums text-[var(--ed-text)]">
                                                    {p.progress_percent}%
                                                </span>
                                            </div>
                                            <div className="mt-2 h-[5px] w-full overflow-hidden rounded-[2px] bg-[var(--ed-border)]">
                                                <div
                                                    className="h-full bg-[#F4C430] transition-all duration-500"
                                                    style={{ width: `${Math.min(100, Math.max(0, p.progress_percent))}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </Reveal>
                            ))
                        )}
                    </div>
                </div>
            </section>

            {/* =====================================================================
                03 / PUBLIKASI, PENGUMUMAN & PORTAL LOMBA
               ===================================================================== */}
            <section className="border-b border-[var(--ed-border)] bg-[var(--ed-surface)] py-20 sm:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                03 // PUBLIKASI &amp; INFORMASI
                            </span>
                            <h2 className="font-display mt-2 text-3xl font-bold text-[var(--ed-text)] sm:text-5xl">
                                Berita &amp; Kabar Sekolah
                            </h2>
                        </div>
                        <div className="flex items-center gap-5">
                            <Link
                                href="/pengumuman"
                                className="font-mono text-xs uppercase tracking-wider text-[var(--ed-steel)] transition hover:text-[var(--ed-accent)]"
                            >
                                Pengumuman
                            </Link>
                            <Link
                                href="/berita"
                                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--ed-text)] transition hover:text-[var(--ed-accent)]"
                            >
                                Semua Berita <ArrowRight className="h-3.5 w-3.5 text-[var(--ed-accent)]" />
                            </Link>
                        </div>
                    </div>

                    {latestArticles.length === 0 ? (
                        <p className="text-sm text-[var(--ed-muted)]">Belum ada berita diterbitkan.</p>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {latestArticles.slice(0, 3).map((art) => (
                                <Link
                                    key={art.id}
                                    href={`/berita/${art.slug}`}
                                    className="group flex flex-col overflow-hidden rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-card)] transition hover:border-[#F4C430]"
                                >
                                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-[var(--ed-border)] bg-[var(--ed-surface-alt)]">
                                        {art.cover_image ? (
                                            <img
                                                src={storageUrl(art.cover_image) || ''}
                                                alt={art.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center font-mono text-xs uppercase tracking-widest text-[var(--ed-muted)]">
                                                BERITA OSIS
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-1 flex-col justify-between p-5">
                                        <div>
                                            <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider">
                                                <span className="font-semibold text-[var(--ed-accent)]">{art.category}</span>
                                                <span className="text-[var(--ed-muted)]">{formatDate(art.published_at)}</span>
                                            </div>
                                            <h3 className="font-display mt-3 line-clamp-2 text-xl font-bold leading-snug text-[var(--ed-text)] transition-colors group-hover:text-[var(--ed-accent)]">
                                                {art.title}
                                            </h3>
                                            {art.excerpt && (
                                                <p className="mt-2 line-clamp-2 text-sm text-[var(--ed-text-2)]">
                                                    {art.excerpt}
                                                </p>
                                            )}
                                        </div>
                                        <span className="mt-5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                            Baca Selengkapnya <ArrowUpRight className="h-3.5 w-3.5" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    {/* Papan Pengumuman Resmi + Portal Perlombaan Antar Kelas */}
                    <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-bg)] p-6 lg:col-span-8">
                            <div className="mb-4 flex items-center justify-between border-b border-[var(--ed-border)] pb-3">
                                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                    // PENGUMUMAN RESMI OSIS
                                </span>
                                <Link
                                    href="/pengumuman"
                                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--ed-text-2)] hover:text-[var(--ed-text)]"
                                >
                                    Lihat Semua →
                                </Link>
                            </div>
                            <div className="divide-y divide-[var(--ed-border)]">
                                {latestAnnouncements.length === 0 ? (
                                    <p className="py-4 text-sm text-[var(--ed-muted)]">Belum ada pengumuman aktif.</p>
                                ) : (
                                    latestAnnouncements.slice(0, 3).map((a) => (
                                        <Link
                                            key={a.id}
                                            href={`/pengumuman/${a.slug}`}
                                            className="group flex flex-col justify-between gap-2 py-3.5 transition sm:flex-row sm:items-center"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <h4 className="font-display truncate text-base font-semibold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                                    {a.title}
                                                </h4>
                                                <p className="line-clamp-1 text-xs text-[var(--ed-muted)]">{a.content}</p>
                                            </div>
                                            <span className="shrink-0 font-mono text-[11px] text-[var(--ed-steel)]">
                                                {formatDate(a.published_at)}
                                            </span>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col justify-between rounded-[8px] border border-[#2A3036] bg-[#161B22] p-6 text-[#F3F4F1] lg:col-span-4">
                            <div>
                                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4C430]">
                                    <Trophy className="h-3.5 w-3.5" /> PORTAL LOMBA SISWA
                                </span>
                                <h3 className="font-display mt-2 text-xl font-bold text-[#F3F4F1]">
                                    {primaryEvent ? primaryEvent.name : 'Perlombaan Antar Kelas'}
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-[#A1A8AE]">
                                    Pantau {summary.competitions_count} cabang lomba aktif, cek status pendaftaran kelas,
                                    atau ajukan koreksi data peserta secara terbuka tanpa login.
                                </p>
                            </div>
                            <div className="mt-5 flex flex-wrap gap-2">
                                <Link
                                    href="/lomba"
                                    className="inline-flex items-center gap-1 rounded-[6px] bg-[#F4C430] px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#0B0D0E] hover:bg-[#E5B520]"
                                >
                                    Cabang Lomba
                                </Link>
                                <Link
                                    href="/peserta"
                                    className="inline-flex items-center gap-1 rounded-[6px] border border-white/20 bg-white/5 px-3 py-2 font-mono text-[11px] uppercase text-[#F3F4F1] hover:border-[#F4C430]"
                                >
                                    Status Kelas
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* =====================================================================
                04 / KEPENGURUSAN 2026/2027
               ===================================================================== */}
            <section className="border-b border-[var(--ed-border)] bg-[var(--ed-bg)] py-20 sm:py-24">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                04 // KEPENGURUSAN 2026/2027
                            </span>
                            <h2 className="font-display mt-2 text-3xl font-bold text-[var(--ed-text)] sm:text-5xl">
                                Pengurus Inti &amp; 6 Seksi Bidang
                            </h2>
                        </div>
                        <Link
                            href="/struktur"
                            className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface)] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[var(--ed-text)] transition hover:border-[#F4C430] hover:text-[var(--ed-accent)]"
                        >
                            Struktur Lengkap ({summary.officers_count ?? 51}) <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {coreOfficers.length > 0 && (
                        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
                            {coreOfficers.map((o) => {
                                const photo = storageUrl(o.photo);
                                return (
                                    <Link
                                        key={o.id}
                                        href="/struktur"
                                        className="group overflow-hidden rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] transition hover:border-[#F4C430]"
                                    >
                                        <div className="aspect-[3/4] w-full overflow-hidden bg-[#14171A]">
                                            {photo ? (
                                                <img
                                                    src={photo}
                                                    alt={o.full_name}
                                                    loading="lazy"
                                                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full flex-col items-center justify-center bg-[#14171A] p-4">
                                                    <span className="font-display text-3xl font-bold text-[#F4C430]">
                                                        {getInitials(o.full_name)}
                                                    </span>
                                                    <span className="mt-1 font-mono text-[10px] tracking-widest text-[#707880]">
                                                        OSIS 26/27
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="border-t border-[var(--ed-border)] p-3.5">
                                            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[var(--ed-steel)]">
                                                {o.position_title}
                                            </p>
                                            <h3 className="font-display mt-1 line-clamp-1 text-sm font-bold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                                {o.full_name}
                                            </h3>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}

                    {/* Direktori 6 Seksi Bidang */}
                    {divisions.length > 0 && (
                        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {divisions.map((div, idx) => (
                                <Link
                                    key={div.id}
                                    href="/struktur"
                                    className="group flex items-start justify-between gap-4 rounded-[8px] border border-[var(--ed-border)] bg-[var(--ed-surface)] p-5 transition hover:border-[#F4C430]"
                                >
                                    <div className="min-w-0">
                                        <span className="font-mono text-[11px] font-semibold text-[var(--ed-accent)]">
                                            SEKBID 0{idx + 1}
                                        </span>
                                        <h4 className="font-display mt-1 text-base font-bold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                            {div.name}
                                        </h4>
                                        <p className="mt-1.5 font-mono text-[11px] text-[var(--ed-muted)]">
                                            {div.officers_count} PENGURUS • {div.work_programs_count} PROKER
                                        </p>
                                    </div>
                                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--ed-muted)] transition group-hover:text-[var(--ed-accent)]" />
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* =====================================================================
                05 / DOKUMENTASI KEGIATAN
               ===================================================================== */}
            {latestGalleries.length > 0 && (
                <section className="border-b border-[var(--ed-border)] bg-[var(--ed-surface)] py-20 sm:py-24">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                        <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div>
                                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ed-accent)]">
                                    05 // DOKUMENTASI KEGIATAN
                                </span>
                                <h2 className="font-display mt-2 text-3xl font-bold text-[var(--ed-text)] sm:text-5xl">
                                    Arsip Foto Kegiatan Sekolah
                                </h2>
                            </div>
                            <Link
                                href="/dokumentasi"
                                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--ed-text-2)] transition hover:text-[var(--ed-accent)]"
                            >
                                Seluruh Galeri <ArrowRight className="h-4 w-4 text-[var(--ed-accent)]" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                            <button
                                type="button"
                                onClick={() => setLightboxIdx(0)}
                                className="group relative aspect-[4/3] w-full overflow-hidden rounded-[8px] border border-[var(--ed-border)] bg-[#0B0D0E] text-left lg:col-span-7 lg:aspect-auto lg:min-h-[430px]"
                            >
                                <img
                                    src={storageUrl(latestGalleries[0].image_path) || ''}
                                    alt={latestGalleries[0].title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/90 via-transparent to-transparent" />
                                <span className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-[6px] border border-white/20 bg-[#0B0D0E]/85 text-white opacity-0 transition group-hover:opacity-100">
                                    <Maximize2 className="h-4 w-4 text-[#F4C430]" />
                                </span>
                                <div className="absolute inset-x-0 bottom-0 p-6">
                                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F4C430]">
                                        {latestGalleries[0].category}
                                    </p>
                                    <p className="font-display mt-1 text-2xl font-bold text-[#F3F4F1]">
                                        {latestGalleries[0].title}
                                    </p>
                                </div>
                            </button>

                            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
                                {latestGalleries.slice(1, 5).map((g, idx) => (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => setLightboxIdx(idx + 1)}
                                        className="group relative aspect-[4/3] overflow-hidden rounded-[8px] border border-[var(--ed-border)] bg-[#0B0D0E] text-left"
                                    >
                                        <img
                                            src={storageUrl(g.image_path) || ''}
                                            alt={g.title}
                                            loading="lazy"
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D0E]/90 via-transparent to-transparent" />
                                        <div className="absolute inset-x-0 bottom-0 p-3">
                                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#F4C430]">
                                                {g.category}
                                            </p>
                                            <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[#F3F4F1]">
                                                {g.title}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* =====================================================================
                06 / KANAL ASPIRASI SISWA
               ===================================================================== */}
            <section className="bg-editorial-grid bg-[var(--ed-bg)] py-24 sm:py-28">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Reveal>
                        <div className="rounded-[8px] border border-[#2A3036] bg-[#161B22] p-8 text-[#F3F4F1] shadow-elevated sm:p-14">
                            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#8FA3B0]">
                                06 // KANAL ASPIRASI SISWA
                            </span>
                            <h2 className="font-display mt-4 text-3xl font-bold uppercase leading-[1.02] tracking-[-0.03em] text-[#F3F4F1] sm:text-5xl lg:text-6xl">
                                SUARA SISWA, <span className="text-[#F4C430]">ARAH KEMAJUAN SEKOLAH.</span>
                            </h2>
                            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#A1A8AE]">
                                Sampaikan ide, saran, kritik membangun, dan aspirasi untuk SMK Negeri 1 Air Putih yang
                                lebih baik. Setiap aspirasi dicatat secara privat dan ditindaklanjuti oleh pengurus OSIS
                                serta Guru Pembina.
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-3">
                                <Link
                                    href="/aspirasi"
                                    className="inline-flex h-12 items-center gap-2 rounded-[6px] bg-[#F4C430] px-6 font-mono text-xs font-bold uppercase tracking-wider text-[#0B0D0E] transition hover:bg-[#E5B520]"
                                >
                                    <MessageSquarePlus className="h-4 w-4" />
                                    Sampaikan Aspirasi Sekarang
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                                <Link
                                    href="/pengaduan-bullying"
                                    className="inline-flex h-12 items-center gap-2 rounded-[6px] border border-rose-400/40 bg-rose-500/15 px-6 font-mono text-xs font-semibold uppercase tracking-wider text-rose-200 transition hover:border-rose-400 hover:bg-rose-500/25"
                                >
                                    Pengaduan Bullying (Rahasia BK)
                                </Link>
                                <Link
                                    href="/kontak"
                                    className="inline-flex h-12 items-center gap-2 rounded-[6px] border border-white/20 bg-white/5 px-6 font-mono text-xs uppercase tracking-wider text-[#F3F4F1] transition hover:border-[#F4C430]"
                                >
                                    Hubungi Pengurus OSIS
                                </Link>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Fullscreen Lightbox Modal */}
            <AnimatePresence>
                {activeLightbox && lightboxIdx !== null && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        role="dialog"
                        aria-modal="true"
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
                        onClick={() => setLightboxIdx(null)}
                    >
                        <button
                            type="button"
                            onClick={() => setLightboxIdx(null)}
                            aria-label="Tutup lightbox"
                            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-[6px] border border-white/20 bg-[#14171A] text-white hover:border-[#F4C430] hover:text-[#F4C430]"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <div
                            className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-[8px] border border-white/15 bg-[#14171A]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex max-h-[72vh] items-center justify-center bg-[#0B0D0E]">
                                <img
                                    src={storageUrl(activeLightbox.image_path) || ''}
                                    alt={activeLightbox.title}
                                    className="max-h-[72vh] w-auto object-contain"
                                />
                            </div>
                            <div className="flex items-center justify-between border-t border-white/10 p-5">
                                <div>
                                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#F4C430]">
                                        {activeLightbox.category} • {formatDate(activeLightbox.activity_date)}
                                    </p>
                                    <h3 className="font-display mt-1 text-xl font-bold text-[#F3F4F1]">
                                        {activeLightbox.title}
                                    </h3>
                                </div>
                                <span className="font-mono text-xs text-[#8FA3B0]">
                                    {String(lightboxIdx + 1).padStart(2, '0')} / {String(latestGalleries.length).padStart(2, '0')}
                                </span>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </PublicLayout>
    );
}
