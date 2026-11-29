import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Calendar } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card } from '@/components/ui/primitives';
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34465B] hover:text-sage-700"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Pengumuman
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <Card className="p-6 sm:p-10 lg:col-span-8">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096]">
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                {formatDateTime(announcement.published_at)}
                            </span>
                            {announcement.event && (
                                <span className="rounded-full bg-[#E7ECF1] px-2.5 py-0.5 font-medium text-[#34465B]">
                                    {announcement.event.name}
                                </span>
                            )}
                            {announcement.competition && (
                                <Link
                                    href={`/lomba/${announcement.competition.slug}`}
                                    className="rounded-full bg-sage-50 px-2.5 py-0.5 font-semibold text-sage-700 hover:underline"
                                >
                                    {announcement.competition.name}
                                </Link>
                            )}
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#26354B] sm:text-3xl">
                            {announcement.title}
                        </h1>

                        {imgSrc && (
                            <img
                                src={imgSrc}
                                alt={announcement.title}
                                className="mt-6 max-h-[380px] w-full rounded-2xl border border-[#DCE3EA] object-cover"
                            />
                        )}

                        <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[#34465B] sm:text-base">
                            {announcement.content}
                        </div>
                    </Card>

                    <div className="lg:col-span-4">
                        <Card className="p-6">
                            <h2 className="text-sm font-bold text-[#26354B]">Pengumuman Lainnya</h2>
                            <div className="mt-4 space-y-3">
                                {otherAnnouncements.length === 0 ? (
                                    <p className="text-xs text-[#718096]">Tidak ada pengumuman lainnya.</p>
                                ) : (
                                    otherAnnouncements.map((item) => (
                                        <Link
                                            key={item.id}
                                            href={`/pengumuman/${item.slug}`}
                                            className="block rounded-xl bg-[#E7ECF1] p-3.5 transition hover:bg-sage-50"
                                        >
                                            <p className="text-xs font-semibold text-[#26354B]">{item.title}</p>
                                            <p className="mt-1 text-[11px] text-[#718096]">
                                                {formatDate(item.published_at)}
                                            </p>
                                        </Link>
                                    ))
                                )}
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}

