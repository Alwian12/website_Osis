import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search, ArrowRight } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, EmptyState, Input, Pagination } from '@/components/ui/primitives';
import { AnnouncementItem, Paginated } from '@/types';
import { formatDate } from '@/lib/utils';

export default function PublicAnnouncements({
    announcements,
    filters,
}: {
    announcements: Paginated<AnnouncementItem>;
    filters: { search?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/pengumuman', { search }, { preserveState: true, replace: true });
    };

    return (
        <PublicLayout>
            <Head title="Pengumuman OSIS" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">Informasi Resmi</p>
                        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                            Pengumuman OSIS
                        </h1>
                    </div>
                    <form onSubmit={applyFilter} className="flex w-full max-w-sm gap-2">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari pengumuman..."
                                className="pl-10"
                            />
                        </div>
                        <Button type="submit" variant="outline">
                            Cari
                        </Button>
                    </form>
                </div>

                {announcements.data.length === 0 ? (
                    <EmptyState
                        title="Belum ada pengumuman"
                        description="Pengumuman resmi dari pengurus OSIS akan tampil di halaman ini."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {announcements.data.map((a) => (
                            <Link key={a.id} href={`/pengumuman/${a.slug}`} className="group block">
                                <Card className="flex h-full flex-col justify-between p-6 transition group-hover:-translate-y-0.5 group-hover:border-sage-300">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096]">
                                            <span>{formatDate(a.published_at)}</span>
                                            {a.competition && (
                                                <span className="rounded-full bg-sage-50 px-2.5 py-0.5 font-medium text-sage-700">
                                                    {a.competition.name}
                                                </span>
                                            )}
                                        </div>
                                        <h2 className="mt-2.5 text-lg font-bold text-[#26354B] group-hover:text-sage-700">
                                            {a.title}
                                        </h2>
                                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#718096]">
                                            {a.content}
                                        </p>
                                    </div>
                                    <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-sage-700">
                                        Baca selengkapnya <ArrowRight className="h-3.5 w-3.5" />
                                    </span>
                                </Card>
                            </Link>
                        ))}
                    </div>
                )}

                <Pagination links={announcements.links} />
            </div>
        </PublicLayout>
    );
}

