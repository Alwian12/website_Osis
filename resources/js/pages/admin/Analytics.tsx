import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { Download, Printer } from 'lucide-react';
import { SharedPageProps } from '@/types';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    LineChart,
    Line,
} from 'recharts';
import AdminLayout from '@/layouts/AdminLayout';
import { Button, Card, Select } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';

export default function AdminAnalytics({
    events,
    filters,
    perCompetition,
    byClass,
    byStatus,
    timeline,
    reportsSummary,
    eventRecap,
}: {
    events: Array<{ id: number; name: string; period_year: string }>;
    filters: { event_id?: string };
    perCompetition: Array<{ id: number; name: string; quota: number; participants_count: number }>;
    byClass: Array<{ class: string; total: number }>;
    byStatus: Array<{ verification_status: string; total: number }>;
    timeline: Array<{ date: string; total: number }>;
    reportsSummary: Array<{ status: string; total: number }>;
    eventRecap: Array<{
        id: number;
        name: string;
        period_year: string;
        status: string;
        competitions_count: number;
        participants_count: number;
    }>;
}) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const [eventId, setEventId] = useState(filters.event_id || '');

    const handleEventChange = (val: string) => {
        setEventId(val);
        router.get(`${portalBase}/statistik`, { event_id: val }, { preserveState: true, replace: true });
    };

    const exportHref = (format: 'xlsx' | 'csv') => {
        const params = new URLSearchParams({ format });
        if (eventId) params.set('event_id', eventId);
        return `${portalBase}/statistik/ekspor?${params.toString()}`;
    };

    return (
        <AdminLayout
            title="Laporan & Statistik"
            breadcrumb="Statistik"
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    <a
                        href={exportHref('xlsx')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-sage-600 px-3.5 text-xs font-semibold text-white hover:bg-sage-700"
                    >
                        <Download className="h-3.5 w-3.5" /> Ekspor Excel (.xlsx)
                    </a>
                    <a
                        href={exportHref('csv')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9D3DE] bg-white px-3.5 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                    >
                        <Download className="h-3.5 w-3.5" /> CSV
                    </a>
                    <Button size="sm" variant="outline" onClick={() => window.print()}>
                        <Printer className="h-3.5 w-3.5" /> Cetak / PDF
                    </Button>
                </div>
            }
        >
            <Head title="Laporan & Statistik" />

            <div className="mb-6 flex items-center justify-between gap-4">
                <Select value={eventId} onChange={(e) => handleEventChange(e.target.value)} className="max-w-xs">
                    <option value="">Semua Kegiatan</option>
                    {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                            {ev.name} ({ev.period_year})
                        </option>
                    ))}
                </Select>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="p-5 lg:col-span-6">
                    <h2 className="mb-4 text-sm font-bold text-[#26354B]">Perbandingan Peserta Antar Cabang</h2>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={perCompetition}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3EA" />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Bar dataKey="participants_count" name="Peserta" fill="#607D9B" radius={[6, 6, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card className="p-5 lg:col-span-6">
                    <h2 className="mb-4 text-sm font-bold text-[#26354B]">Perkembangan Pendaftaran (14 Hari)</h2>
                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={timeline}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#DCE3EA" />
                                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Line
                                    type="monotone"
                                    dataKey="total"
                                    name="Pendaftar"
                                    stroke="#26354B"
                                    strokeWidth={2.5}
                                    dot={{ r: 3 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="p-5">
                    <h2 className="mb-3 text-sm font-bold text-[#26354B]">Peserta Berdasarkan Kelas</h2>
                    <div className="space-y-2">
                        {byClass.map((row) => (
                            <div key={row.class} className="flex items-center justify-between text-sm">
                                <span className="font-medium text-[#34465B]">{row.class}</span>
                                <span className="tabular-nums rounded-full bg-sage-50 px-2.5 py-0.5 text-xs font-bold text-sage-800">
                                    {row.total}
                                </span>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card className="p-5">
                    <h2 className="mb-3 text-sm font-bold text-[#26354B]">Peserta Berdasarkan Status</h2>
                    <div className="space-y-2.5">
                        {byStatus.map((row) => (
                            <div key={row.verification_status} className="flex items-center justify-between">
                                <StatusBadge status={row.verification_status} />
                                <span className="tabular-nums text-sm font-bold text-[#26354B]">{row.total}</span>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card className="p-5">
                    <h2 className="mb-3 text-sm font-bold text-[#26354B]">Ringkasan Laporan Kesalahan</h2>
                    <div className="space-y-2.5">
                        {reportsSummary.map((row) => (
                            <div key={row.status} className="flex items-center justify-between">
                                <StatusBadge status={row.status} />
                                <span className="tabular-nums text-sm font-bold text-[#26354B]">{row.total}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>

            <Card className="mt-6 overflow-hidden">
                <div className="border-b border-[#DCE3EA] px-5 py-4">
                    <h2 className="text-sm font-bold text-[#26354B]">Rekapitulasi Seluruh Kegiatan</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                            <tr>
                                <th className="px-5 py-3">Kegiatan</th>
                                <th className="px-5 py-3">Periode</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Cabang Lomba</th>
                                <th className="px-5 py-3">Total Peserta</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE3EA]">
                            {eventRecap.map((ev) => (
                                <tr key={ev.id}>
                                    <td className="px-5 py-3 font-semibold text-[#26354B]">{ev.name}</td>
                                    <td className="px-5 py-3 text-xs text-[#718096]">{ev.period_year}</td>
                                    <td className="px-5 py-3">
                                        <StatusBadge status={ev.status} />
                                    </td>
                                    <td className="tabular-nums px-5 py-3 font-medium">{ev.competitions_count}</td>
                                    <td className="tabular-nums px-5 py-3 font-bold text-sage-700">
                                        {ev.participants_count}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AdminLayout>
    );
}

