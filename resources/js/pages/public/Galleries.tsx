import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Calendar, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, EmptyState, Pagination } from '@/components/ui/primitives';
import { Paginated } from '@/types';
import { formatDate, storageUrl } from '@/lib/utils';

interface GalleryItem {
    id: number;
    title: string;
    category: string;
    description?: string | null;
    image_path: string;
    activity_date?: string | null;
    period?: { name: string } | null;
}

export default function PublicGalleries({
    galleries,
    categories,
    filters,
}: {
    galleries: Paginated<GalleryItem>;
    categories: string[];
    filters: { category?: string };
}) {
    const [activeIdx, setActiveIdx] = useState<number | null>(null);
    const items = galleries.data;
    const activeItem = activeIdx !== null ? items[activeIdx] : null;

    useEffect(() => {
        if (activeIdx === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setActiveIdx(null);
            if (e.key === 'ArrowRight') setActiveIdx((i) => (i === null ? null : (i + 1) % items.length));
            if (e.key === 'ArrowLeft') setActiveIdx((i) => (i === null ? null : (i - 1 + items.length) % items.length));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [activeIdx, items.length]);

    return (
        <PublicLayout>
            <Head title="Galeri Dokumentasi OSIS" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-[var(--ed-accent)]">Arsip Visual</p>
                    <h1 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-[var(--ed-text)]">
                        Dokumentasi Kegiatan OSIS
                    </h1>
                    <p className="mt-1 text-sm text-[var(--ed-muted)]">
                        Klik foto mana saja untuk memperbesar dalam tampilan layar penuh.
                    </p>
                </div>

                {categories.length > 0 && (
                    <div className="mb-6 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => router.get('/dokumentasi')}
                            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                                !filters.category
                                    ? 'bg-[#F4C430] text-[#0B0D0E] shadow-sm'
                                    : 'border border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] hover:border-[#F4C430]/60'
                            }`}
                        >
                            Semua
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => router.get('/dokumentasi', { category: cat })}
                                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                                    filters.category === cat
                                        ? 'bg-[#F4C430] text-[#0B0D0E] shadow-sm'
                                        : 'border border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] hover:border-[#F4C430]/60'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                )}

                {items.length === 0 ? (
                    <EmptyState
                        title="Belum ada dokumentasi foto"
                        description="Foto dokumentasi kegiatan OSIS akan ditampilkan di sini setelah diunggah oleh pengurus."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((g, idx) => (
                            <Card
                                key={g.id}
                                className="group cursor-pointer overflow-hidden border border-[var(--ed-border)] bg-[var(--ed-surface)] transition-all duration-200 hover:-translate-y-1 hover:border-[#F4C430]/60 hover:shadow-elevated"
                                onClick={() => setActiveIdx(idx)}
                            >
                                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#161B22]">
                                    <img
                                        src={storageUrl(g.image_path) || ''}
                                        alt={g.title}
                                        loading="lazy"
                                        decoding="async"
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                    <div className="absolute inset-0 bg-[#0B0D0E]/0 transition group-hover:bg-[#0B0D0E]/25" />
                                    <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0D0E]/75 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                                        <Maximize2 className="h-4 w-4" />
                                    </span>
                                </div>
                                <div className="p-4">
                                    <span className="rounded-full border border-[#F4C430]/35 bg-[#F4C430]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--ed-accent)]">
                                        {g.category}
                                    </span>
                                    <h2 className="font-display mt-2 text-sm font-bold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                        {g.title}
                                    </h2>
                                    {g.description && (
                                        <p className="mt-1 line-clamp-2 text-xs text-[var(--ed-muted)]">{g.description}</p>
                                    )}
                                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-[var(--ed-muted)]">
                                        <Calendar className="h-3 w-3 text-[var(--ed-accent)]" />
                                        {formatDate(g.activity_date)} {g.period ? `• ${g.period.name}` : ''}
                                    </p>
                                </div>
                            </Card>
                        ))}
                    </div>
                )}

                <Pagination links={galleries.links} />
            </div>

            {/* Interactive Fullscreen Lightbox */}
            {activeItem && activeIdx !== null && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={activeItem.title}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B2738]/92 p-4 backdrop-blur-sm"
                    onClick={() => setActiveIdx(null)}
                >
                    <button
                        type="button"
                        onClick={() => setActiveIdx(null)}
                        aria-label="Tutup pratinjau foto"
                        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#26354B]/80 text-[#F7F8FA] transition hover:bg-[#607D9B]"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    {items.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveIdx((activeIdx - 1 + items.length) % items.length);
                                }}
                                aria-label="Foto sebelumnya"
                                className="absolute left-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#26354B]/80 text-[#F7F8FA] transition hover:bg-[#607D9B]"
                            >
                                <ChevronLeft className="h-5 w-5" />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveIdx((activeIdx + 1) % items.length);
                                }}
                                aria-label="Foto berikutnya"
                                className="absolute right-3 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#26354B]/80 text-[#F7F8FA] transition hover:bg-[#607D9B]"
                            >
                                <ChevronRight className="h-5 w-5" />
                            </button>
                        </>
                    )}

                    <div
                        className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#26354B] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex max-h-[70vh] items-center justify-center bg-[#1B2738]">
                            <img
                                src={storageUrl(activeItem.image_path) || ''}
                                alt={activeItem.title}
                                className="max-h-[70vh] w-auto object-contain"
                            />
                        </div>
                        <div className="flex flex-col justify-between gap-2 p-5 text-[#F7F8FA] sm:flex-row sm:items-center">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="rounded-full bg-[#B5A58A]/15 px-2.5 py-0.5 font-bold text-[#B5A58A]">
                                        {activeItem.category}
                                    </span>
                                    <span className="text-[#DCE3EA]/75">{formatDate(activeItem.activity_date)}</span>
                                </div>
                                <h3 className="mt-1.5 text-base font-extrabold text-[#F7F8FA]">{activeItem.title}</h3>
                                {activeItem.description && (
                                    <p className="mt-1 text-xs text-[#DCE3EA]/80">{activeItem.description}</p>
                                )}
                            </div>
                            <span className="shrink-0 text-xs font-semibold text-[#B5A58A]">
                                {activeIdx + 1} / {items.length}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </PublicLayout>
    );
}
