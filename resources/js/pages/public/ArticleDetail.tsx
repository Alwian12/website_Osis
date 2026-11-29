import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/primitives';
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34465B] hover:text-sage-700"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Berita & Artikel
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <Card className="p-6 sm:p-10 lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#718096]">
                            <span className="rounded-full bg-sage-50 px-2.5 py-0.5 font-semibold uppercase text-sage-800">
                                {article.category}
                            </span>
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                {formatDateTime(article.published_at)}
                            </span>
                            {article.author && (
                                <span className="inline-flex items-center gap-1">
                                    <User className="h-3.5 w-3.5 text-sage-600" />
                                    {article.author.name}
                                </span>
                            )}
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#26354B] sm:text-3xl">
                            {article.title}
                        </h1>

                        {cover && (
                            <img
                                src={cover}
                                alt={article.title}
                                className="mt-6 max-h-[380px] w-full rounded-2xl object-cover"
                            />
                        )}

                        <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[#34465B] sm:text-base">
                            {article.content}
                        </div>
                    </Card>

                    <div className="lg:col-span-4">
                        <Card className="p-6">
                            <h2 className="text-sm font-bold text-[#26354B]">Berita Lainnya</h2>
                            <div className="mt-4 space-y-3">
                                {related.map((r) => (
                                    <Link
                                        key={r.id}
                                        href={`/berita/${r.slug}`}
                                        className="block rounded-xl bg-[#E7ECF1] p-3.5 transition hover:bg-sage-50"
                                    >
                                        <p className="text-xs font-semibold text-[#26354B]">{r.title}</p>
                                        <p className="mt-1 text-[11px] text-[#718096]">{formatDate(r.published_at)}</p>
                                    </Link>
                                ))}
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}

