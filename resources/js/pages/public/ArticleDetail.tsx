import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { ShareButtons } from '@/components/ShareButtons';
import { formatDate, formatDateTime, storageUrl } from '@/lib/utils';

export default function PublicArticleDetail({
    article,
    related,
}: {
    article: {
        id: number;
        title: string;
        category: string;
        content: string;
        cover_image?: string | null;
        published_at?: string | null;
        author?: { name: string; position_title?: string | null } | null;
    };
    related: Array<{ id: number; title: string; slug: string; category: string; published_at?: string | null }>;
}) {
    const cover = storageUrl(article.cover_image);

    return (
        <PublicLayout>
            <Head title={article.title} />

            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
                <Link
                    href="/berita"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ed-muted)] transition hover:text-[var(--ed-accent)]"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Berita &amp; Artikel
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <article className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 sm:p-10 lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ed-muted)]">
                            <span className="rounded-full border border-[#F4C430]/35 bg-[#F4C430]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-[var(--ed-accent)]">
                                {article.category}
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-[var(--ed-accent)]" />
                                {formatDateTime(article.published_at)}
                            </span>
                            {article.author && (
                                <span className="inline-flex items-center gap-1">
                                    <User className="h-3.5 w-3.5 text-[var(--ed-accent)]" />
                                    {article.author.name}
                                </span>
                            )}
                        </div>

                        <h1 className="font-display mt-4 text-2xl font-extrabold tracking-tight text-[var(--ed-text)] sm:text-3xl">
                            {article.title}
                        </h1>

                        <ShareButtons title={article.title} className="mt-4" />

                        {cover && (
                            <img
                                src={cover}
                                alt={article.title}
                                className="mt-6 max-h-[380px] w-full rounded-2xl border border-[var(--ed-border)] object-cover"
                            />
                        )}

                        <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[var(--ed-text)]/90 sm:text-base">
                            {article.content}
                        </div>

                        <div className="mt-8 border-t border-[var(--ed-border)] pt-5">
                            <p className="mb-2 text-xs font-semibold text-[var(--ed-muted)]">
                                Bagikan berita ini ke grup kelas:
                            </p>
                            <ShareButtons title={article.title} />
                        </div>
                    </article>

                    <aside className="lg:col-span-4">
                        <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6">
                            <h2 className="font-display text-sm font-bold text-[var(--ed-text)]">Berita Lainnya</h2>
                            <div className="mt-4 space-y-3">
                                {related.map((r) => (
                                    <Link
                                        key={r.id}
                                        href={`/berita/${r.slug}`}
                                        className="block rounded-xl border border-[var(--ed-border)] bg-[var(--ed-bg)] p-3.5 transition hover:border-[#F4C430]/60"
                                    >
                                        <p className="text-xs font-semibold text-[var(--ed-text)]">{r.title}</p>
                                        <p className="mt-1 font-mono text-[11px] text-[var(--ed-muted)]">
                                            {formatDate(r.published_at)}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </PublicLayout>
    );
}
