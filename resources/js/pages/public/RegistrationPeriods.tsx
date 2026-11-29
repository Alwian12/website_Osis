import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Clock, ArrowRight } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, EmptyState } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { CompetitionItem } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function PublicRegistrationPeriods({
    competitions,
}: {
    competitions: CompetitionItem[];
}) {
    return (
        <PublicLayout>
            <Head title="Periode Pendaftaran" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                        Jadwal Pendaftaran
                    </p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        Periode Pendaftaran Lomba
                    </h1>
                    <p className="mt-2 text-sm text-[#718096]">
                        Status pendaftaran diperbarui otomatis berdasarkan jadwal resmi OSIS. Pendaftaran yang sudah
                        ditutup tetap menampilkan informasi lomba dan daftar peserta.
                    </p>
                </div>

                {competitions.length === 0 ? (
                    <EmptyState
                        title="Belum ada jadwal pendaftaran"
                        description="Jadwal periode pendaftaran cabang lomba akan ditampilkan di sini."
                    />
                ) : (
                    <Card className="overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                    <tr>
                                        <th className="px-6 py-3.5">Cabang Lomba</th>
                                        <th className="px-6 py-3.5">Dibuka</th>
                                        <th className="px-6 py-3.5">Ditutup</th>
                                        <th className="px-6 py-3.5">Kuota</th>
                                        <th className="px-6 py-3.5">Status</th>
                                        <th className="px-6 py-3.5 text-right">Detail</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#DCE3EA]">
                                    {competitions.map((c) => {
                                        const period = c.latest_registration_period || c.latestRegistrationPeriod;
                                        return (
                                            <tr key={c.id} className="hover:bg-[#F7F8FA]">
                                                <td className="px-6 py-4">
                                                    <p className="font-semibold text-[#26354B]">{c.name}</p>
                                                    <p className="text-xs text-[#718096]">{c.event?.name}</p>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-[#34465B]">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5 text-sage-600" />
                                                        {period ? formatDateTime(period.start_at) : '-'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-xs text-[#34465B]">
                                                    {period ? formatDateTime(period.end_at) : '-'}
                                                </td>
                                                <td className="tabular-nums px-6 py-4 text-xs font-semibold">
                                                    {c.public_participants_count ?? 0} / {period?.quota ?? c.quota}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <StatusBadge status={period?.effective_status || 'unavailable'} />
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Link
                                                        href={`/lomba/${c.slug}`}
                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:underline"
                                                    >
                                                        Buka <ArrowRight className="h-3.5 w-3.5" />
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </div>
        </PublicLayout>
    );
}

