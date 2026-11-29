import React from 'react';
import { Head, router } from '@inertiajs/react';
import { Calendar } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, EmptyState, Select } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

const STATUS_LABELS: Record<string, string> = {
    planned: 'Direncanakan',
    in_progress: 'Sedang Berjalan',
    completed: 'Terlaksana',
    postponed: 'Ditunda',
};

export default function PublicWorkPrograms({
    programs,
    divisions,
    filters,
}: {
    programs: Array<{
        id: number;
        name: string;
        description?: string | null;
        objectives?: string | null;
        pic_name?: string | null;
        target_date?: string | null;
        progress_percent: number;
        status: string;
        division?: { name: string } | null;
        period?: { name: string } | null;
    }>;
    divisions: Array<{ id: number; name: string }>;
    filters: { division_id?: string; status?: string };
}) {
    return (
        <PublicLayout>
            <Head title="Program Kerja OSIS" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                            Transparansi Program
                        </p>
                        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                            Program Kerja OSIS
                        </h1>
                        <p className="mt-2 text-sm text-[#718096]">
                            Pantau rencana dan perkembangan pelaksanaan program kerja seluruh seksi bidang OSIS.
                        </p>
                    </div>
                    <Select
                        value={filters.division_id || ''}
                        onChange={(e) =>
                            router.get('/program-kerja', { division_id: e.target.value }, { preserveState: true })
                        }
                        className="max-w-xs"
                    >
                        <option value="">Semua Bidang / Sekbid</option>
                        {divisions.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.name}
                            </option>
                        ))}
                    </Select>
                </div>

                {programs.length === 0 ? (
                    <EmptyState
                        title="Belum ada program kerja"
                        description="Daftar program kerja OSIS akan ditampilkan di halaman ini."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        {programs.map((p) => (
                            <Card key={p.id} className="p-6">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-xs font-semibold text-sage-800">
                                        {p.division?.name || 'Umum'}
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                        {STATUS_LABELS[p.status] || p.status}
                                    </span>
                                </div>
                                <h2 className="mt-3 text-lg font-bold text-[#26354B]">{p.name}</h2>
                                {p.description && (
                                    <p className="mt-2 text-sm leading-relaxed text-[#34465B]">{p.description}</p>
                                )}
                                <div className="mt-4">
                                    <div className="mb-1 flex items-center justify-between text-xs">
                                        <span className="font-medium text-[#34465B]">Progres</span>
                                        <span className="tabular-nums font-bold text-sage-700">
                                            {p.progress_percent}%
                                        </span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#DCE3EA]">
                                        <div
                                            className="h-full rounded-full bg-sage-600"
                                            style={{ width: `${p.progress_percent}%` }}
                                        />
                                    </div>
                                </div>
                                <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[#DCE3EA] pt-3 text-xs text-[#718096]">
                                    <span>Penanggung Jawab: <strong className="text-[#26354B]">{p.pic_name || '-'}</strong></span>
                                    {p.target_date && (
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                            Target: {formatDate(p.target_date)}
                                        </span>
                                    )}
                                </div>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

