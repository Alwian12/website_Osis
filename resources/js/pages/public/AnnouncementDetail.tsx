import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Calendar } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { ShareButtons } from '@/components/ShareButtons';
import { AnnouncementItem } from '@/types';
import { formatDate, formatDateTime, storageUrl } from '@/lib/utils';

export default function PublicAnnouncementDetail({
    announcement,
    otherAnnouncements,
}: {
    announcement: AnnouncementItem;
    otherAnnouncements: AnnouncementItem[];
}) {
    const imgSrc = storageUrl(announcement.image);

    return (
        <PublicLayout>
            <Head title={announcement.title} />

            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <Link
                    href="/pengumuman"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ed-muted)] transition hover:text-[var(--ed-accent)]"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Pengumuman
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <article className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 sm:p-10 lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ed-muted)]">
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-[var(--ed-accent)]" />
                                {formatDateTime(announcement.published_at)}
                            </span>
                            {announcement.event && (
                                <span className="rounded-full border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-2.5 py-0.5 font-medium text-[var(--ed-text)]">
                                    {announcement.event.name}
                                </span>
                            )}
                            {announcement.competition && (
                                <Link
                                    href={`/lomba/${announcement.competition.slug}`}
                                    className="rounded-full border border-[#F4C430]/40 bg-[#F4C430]/15 px-2.5 py-0.5 font-semibold text-[var(--ed-accent)] hover:underline"
                                >
                                    {announcement.competition.name}
                                </Link>
                            )}
                        </div>

                        <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[var(--ed-text)] sm:text-3xl">
                            {announcement.title}
                        </h1>

                        <ShareButtons title={announcement.title} className="mt-4" />

                        {imgSrc && (
                            <img
                                src={imgSrc}
                                alt={announcement.title}
                                className="mt-6 max-h-[380px] w-full rounded-2xl border border-[var(--ed-border)] object-cover"
                            />
                        )}

                        <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[var(--ed-text)]/90 sm:text-base">
                            {announcement.content}
                        </div>

                        <div className="mt-8 border-t border-[var(--ed-border)] pt-5">
                            <p className="mb-2 text-xs font-semibold text-[var(--ed-muted)]">
                                Bagikan pengumuman ini ke grup kelas:
                            </p>
                            <ShareButtons title={announcement.title} />
                        </div>
                    </article>

                    <aside className="lg:col-span-4">
                        <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6">
                            <h2 className="font-display text-sm font-bold text-[var(--ed-text)]">Pengumuman Lainnya</h2>
                            <div className="mt-4 space-y-3">
                                {otherAnnouncements.length === 0 ? (
                                    <p className="text-xs text-[var(--ed-muted)]">Tidak ada pengumuman lainnya.</p>
                                ) : (
                                    otherAnnouncements.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/pengumuman/${item.slug}`}
                                            className="block rounded-xl border border-[var(--ed-border)] bg-[var(--ed-bg)] p-3.5 transition hover:border-[#F4C430]/60"
                                        >
                                            <p className="text-xs font-semibold text-[var(--ed-text)]">{item.title}</p>
                                            <p className="mt-1 font-mono text-[11px] text-[var(--ed-muted)]">
                                                {formatDate(item.published_at)}
                                            </p>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </PublicLayout>
    );
}
