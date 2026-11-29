import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search, ArrowRight } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, EmptyState, Input, Pagination } from '@/components/ui/primitives';
import { Paginated } from '@/types';
import { formatDate, storageUrl } from '@/lib/utils';

interface ArticleItem {
    id: number;
    title: string;
    slug: string;
    category: string;
    excerpt?: string | null;
    cover_image?: string | null;
    published_at?: string | null;
    author?: { name: string } | null;
}

export default function PublicArticles({
    articles,
    filters,
}: {
    articles: Paginated<ArticleItem>;
    filters: { search?: string; category?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');

    return (
        <PublicLayout>
            <Head title="Berita & Artikel OSIS" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">Publikasi Resmi</p>
                        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                            Berita & Artikel OSIS
                        </h1>
                    </div>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            router.get('/berita', { search }, { preserveState: true });
                        }}
                        className="flex w-full max-w-sm gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari berita atau artikel..."
                                className="pl-10"
                            />
                        </div>
                        <Button type="submit" variant="outline">
                            Cari
                        </Button>
                    </form>
                </div>

                {articles.data.length === 0 ? (
                    <EmptyState title="Belum ada berita" description="Berita dan liputan kegiatan OSIS akan tampil di sini." />
                ) : (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {articles.data.map((a) => {
                            const cover = storageUrl(a.cover_image);
                            return (
                                <Link key={a.id} href={`/berita/${a.slug}`} className="group block">
                                    <Card className="flex h-full flex-col justify-between overflow-hidden transition group-hover:-translate-y-0.5 group-hover:border-sage-300 group-hover:shadow-soft">
                                        {cover && (
                                            <img src={cover} alt={a.title} className="h-44 w-full object-cover" />
                                        )}
                                        <div className="flex flex-1 flex-col justify-between p-6">
                                            <div>
                                                <div className="flex items-center gap-2 text-xs text-[#718096]">
                                                    <span className="rounded-full bg-sage-50 px-2.5 py-0.5 font-semibold uppercase text-sage-800">
                                                        {a.category}
                                                    </span>
                                                    <span>{formatDate(a.published_at)}</span>
                                                </div>
                                                <h2 className="mt-3 text-lg font-bold text-[#26354B] group-hover:text-sage-700">
                                                    {a.title}
                                                </h2>
                                                {a.excerpt && (
                                                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#718096]">
                                                        {a.excerpt}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-sage-700">
                                                Baca selengkapnya <ArrowRight className="h-3.5 w-3.5" />
                                            </span>
                                        </div>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                )}

                <Pagination links={articles.links} />
            </div>
        </PublicLayout>
    );
}

