import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search, ArrowRight, MapPin, Calendar } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, EmptyState, Input, Select } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { CompetitionItem } from '@/types';
import { storageUrl } from '@/lib/utils';

export default function PublicCompetitions({
    competitions,
    events,
    filters,
}: {
    competitions: CompetitionItem[];
    events: Array<{ id: number; name: string; period_year: string }>;
    filters: { search?: string; event_id?: string; type?: string; reg_status?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [eventId, setEventId] = useState(filters.event_id || '');
    const [type, setType] = useState(filters.type || '');
    const [regStatus, setRegStatus] = useState(filters.reg_status || '');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/lomba',
            { search, event_id: eventId, type, reg_status: regStatus },
            { preserveState: true, replace: true }
        );
    };

    return (
        <PublicLayout>
            <Head title="Daftar Cabang Lomba" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">Cabang Lomba</p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        Daftar Cabang Perlombaan
                    </h1>
                    <p className="mt-2 text-sm text-[#718096]">
                        Pilih cabang lomba untuk membaca peraturan, persyaratan, jadwal, serta memeriksa daftar peserta
                        yang sudah terdaftar.
                    </p>
                </div>

                <Card className="mb-8 p-4">
                    <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="relative sm:col-span-4">
                            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama cabang lomba..."
                                className="pl-10"
                            />
                        </div>
                        <Select value={eventId} onChange={(e) => setEventId(e.target.value)} className="sm:col-span-3">
                            <option value="">Semua Kegiatan</option>
                            {events.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                    {ev.name}
                                </option>
                            ))}
                        </Select>
                        <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:col-span-2">
                            <option value="">Semua Jenis</option>
                            <option value="individual">Individu</option>
                            <option value="team">Tim / Kelompok</option>
                        </Select>
                        <Select value={regStatus} onChange={(e) => setRegStatus(e.target.value)} className="sm:col-span-2">
                            <option value="">Status Daftar</option>
                            <option value="open">Dibuka</option>
                            <option value="upcoming">Segera Dibuka</option>
                            <option value="closed">Ditutup</option>
                        </Select>
                        <Button type="submit" className="sm:col-span-1">
                            Cari
                        </Button>
                    </form>
                </Card>

                {competitions.length === 0 ? (
                    <EmptyState
                        title="Cabang lomba tidak ditemukan"
                        description="Coba ubah kata kunci pencarian atau filter kegiatan."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {competitions.map((comp) => {
                            const period = comp.latest_registration_period || comp.latestRegistrationPeriod;
                            const poster = storageUrl(comp.poster);
                            return (
                                <Link key={comp.id} href={`/lomba/${comp.slug}`} className="group block">
                                    <Card className="flex h-full flex-col justify-between overflow-hidden transition group-hover:-translate-y-0.5 group-hover:border-sage-300 group-hover:shadow-soft">
                                        {poster && (
                                            <img
                                                src={poster}
                                                alt={comp.name}
                                                className="h-40 w-full border-b border-[#DCE3EA] object-cover"
                                            />
                                        )}
                                        <div className="flex flex-1 flex-col justify-between p-6">
                                            <div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <StatusBadge status={comp.competition_type} />
                                                    <StatusBadge status={period?.effective_status || 'unavailable'} />
                                                </div>
                                                <h2 className="mt-3 text-lg font-bold text-[#26354B] group-hover:text-sage-700">
                                                    {comp.name}
                                                </h2>
                                                <p className="mt-1 text-xs font-medium text-sage-700">
                                                    {comp.event?.name}
                                                </p>
                                                {comp.description && (
                                                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#718096]">
                                                        {comp.description}
                                                    </p>
                                                )}
                                                <div className="mt-4 space-y-1.5 text-xs text-[#34465B]">
                                                    {comp.schedule && (
                                                        <p className="flex items-center gap-1.5">
                                                            <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                                            {comp.schedule}
                                                        </p>
                                                    )}
                                                    {comp.location && (
                                                        <p className="flex items-center gap-1.5">
                                                            <MapPin className="h-3.5 w-3.5 text-sage-600" />
                                                            {comp.location}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="mt-5 flex items-center justify-between border-t border-[#DCE3EA] pt-4 text-xs">
                                                <span className="tabular-nums font-semibold text-[#34465B]">
                                                    {comp.public_participants_count ?? 0} / {comp.quota} peserta
                                                </span>
                                                <span className="inline-flex items-center gap-1 font-semibold text-sage-700">
                                                    Lihat Detail <ArrowRight className="h-3.5 w-3.5" />
                                                </span>
                                            </div>
                                        </div>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

