import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Calendar, MapPin, ArrowRight } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, EmptyState } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { EventItem } from '@/types';
import { formatDate } from '@/lib/utils';

export default function PublicEvents({ events }: { events: EventItem[] }) {
    return (
        <PublicLayout>
            <Head title="Informasi Kegiatan" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-10 max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">Informasi Kegiatan</p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        Rangkaian Kegiatan OSIS
                    </h1>
                    <p className="mt-2 text-sm text-[#718096]">
                        Daftar kegiatan perlombaan resmi yang diselenggarakan oleh pengurus OSIS beserta cabang lomba di
                        dalamnya.
                    </p>
                </div>

                {events.length === 0 ? (
                    <EmptyState
                        title="Belum ada kegiatan aktif"
                        description="Informasi kegiatan OSIS akan ditampilkan di sini setelah dipublikasikan oleh pengurus."
                    />
                ) : (
                    <div className="space-y-8">
                        {events.map((ev) => (
                            <Card key={ev.id} className="p-6 sm:p-8">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="rounded-full bg-sage-50 px-3 py-1 text-xs font-semibold text-sage-800">
                                        Periode {ev.period_year}
                                    </span>
                                    <StatusBadge status={ev.status} />
                                </div>

                                <h2 className="mt-3 text-2xl font-extrabold text-[#26354B]">{ev.name}</h2>
                                {ev.description && (
                                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#34465B]">
                                        {ev.description}
                                    </p>
                                )}

                                <div className="mt-4 flex flex-wrap gap-5 text-xs font-medium text-[#34465B]">
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-4 w-4 text-sage-600" />
                                        {formatDate(ev.start_date)} – {formatDate(ev.end_date)}
                                    </span>
                                    {ev.location && (
                                        <span className="inline-flex items-center gap-1.5">
                                            <MapPin className="h-4 w-4 text-sage-600" />
                                            {ev.location}
                                        </span>
                                    )}
                                </div>

                                {ev.competitions && ev.competitions.length > 0 && (
                                    <div className="mt-6 border-t border-[#DCE3EA] pt-6">
                                        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#718096]">
                                            Cabang Lomba ({ev.competitions.length})
                                        </h3>
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                            {ev.competitions.map((comp) => (
                                                <Link
                                                    key={comp.id}
                                                    href={`/lomba/${comp.slug}`}
                                                    className="flex items-center justify-between rounded-xl border border-[#DCE3EA] bg-[#F7F8FA] p-3.5 transition hover:border-sage-300"
                                                >
                                                    <div>
                                                        <p className="text-sm font-semibold text-[#26354B]">
                                                            {comp.name}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-[#718096]">
                                                            {comp.public_participants_count ?? 0} / {comp.quota} tercatat
                                                        </p>
                                                    </div>
                                                    <ArrowRight className="h-4 w-4 text-sage-600" />
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

