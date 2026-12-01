import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Search, AlertCircle, Clock, RotateCcw, Grid3X3, List, CheckCircle2, Ticket } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Button, Card, EmptyState, Input, Pagination, Select } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { Paginated, ParticipantItem } from '@/types';
import { formatDateTime } from '@/lib/utils';

interface ClassRecapRow {
    id: number;
    name: string;
    grade: string;
    major?: string | null;
    registered_competitions_count: number;
    cells: Record<number, { count: number; max: number; teams: string[] }>;
}

interface TrackedReg {
    not_found?: boolean;
    query?: string;
    registration_number?: string;
    full_name?: string;
    class?: string;
    team_name?: string | null;
    competition_name?: string | null;
    competition_slug?: string | null;
    event_name?: string | null;
    verification_status?: string;
    public_visibility?: boolean;
    notes?: string | null;
    registered_at?: string | null;
    status_updated_at?: string | null;
}

export default function PublicParticipants({
    participants,
    competitions,
    classRecap = [],
    lastUpdated,
    filters,
    trackedRegistration = null,
    regQuery = '',
}: {
    participants: Paginated<ParticipantItem>;
    competitions: Array<{ id: number; name: string; slug: string; max_entries_per_class?: number }>;
    classRecap?: ClassRecapRow[];
    lastUpdated?: string | null;
    filters: { search?: string; competition_id?: string };
    trackedRegistration?: TrackedReg | null;
    regQuery?: string;
}) {
    const [viewMode, setViewMode] = useState<'class' | 'table'>(
        filters.search || filters.competition_id ? 'table' : 'class'
    );
    const [gradeFilter, setGradeFilter] = useState('');
    const [search, setSearch] = useState(filters.search || '');
    const [competitionId, setCompetitionId] = useState(filters.competition_id || '');
    const [regCode, setRegCode] = useState(regQuery || '');

    const trackReg = (e: React.FormEvent) => {
        e.preventDefault();
        if (!regCode.trim()) return;
        router.get('/peserta', { reg: regCode.trim().toUpperCase() }, { preserveState: true, preserveScroll: true });
    };

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        setViewMode('table');
        router.get('/peserta', { search, competition_id: competitionId }, { preserveState: true, replace: true });
    };

    const resetFilter = () => {
        setSearch('');
        setCompetitionId('');
        router.get('/peserta', {}, { preserveState: true, replace: true });
    };

    const hasFilters = Boolean(filters.search || filters.competition_id);
    const filteredRecap = gradeFilter
        ? classRecap.filter((r) => r.grade === gradeFilter)
        : classRecap;

    return (
        <PublicLayout>
            <Head title="Daftar Peserta Publik" />

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div className="max-w-2xl">
                        <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
                            Transparansi Data Per Kelas
                        </p>
                        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                            Daftar Peserta & Status Kelas
                        </h1>
                        <p className="mt-2 text-sm text-[#718096]">
                            Cek langsung kelas mana yang sudah mendaftar dan kelas mana yang belum terdaftar pada
                            setiap cabang lomba.
                        </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 md:items-end">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#34465B] shadow-sm ring-1 ring-[#CFD8E2]">
                            <Clock className="h-3.5 w-3.5 text-sage-600" />
                            Pembaruan terakhir: {lastUpdated ? formatDateTime(lastUpdated) : '-'}
                        </span>
                        <Link
                            href="/lapor-kesalahan"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline"
                        >
                            <AlertCircle className="h-3.5 w-3.5" /> Nama/kelas belum muncul? Laporkan di sini
                        </Link>
                    </div>
                </div>

                {/* Lacak Status Registrasi Online (REG-YYYY-XXXX) */}
                <div className="mb-7 rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-5">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div>
                            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-[var(--ed-text)]">
                                <Ticket className="h-4 w-4 text-[var(--ed-accent)]" />
                                Lacak Status Pendaftaran Lomba (Kode REG)
                            </h2>
                            <p className="mt-0.5 text-xs text-[var(--ed-muted)]">
                                Sudah mendaftar lomba online? Masukkan nomor registrasi (contoh: <code className="font-mono">REG-2026-0001</code>) untuk cek status verifikasi Sekretaris OSIS.
                            </p>
                        </div>
                        <form onSubmit={trackReg} className="flex w-full gap-2 md:w-auto">
                            <Input
                                value={regCode}
                                onChange={(e) => setRegCode(e.target.value)}
                                placeholder="REG-2026-0001"
                                className="h-9 font-mono text-xs uppercase md:w-52"
                            />
                            <Button type="submit" size="sm">
                                Cek Status
                            </Button>
                        </form>
                    </div>

                    {trackedRegistration && (
                        <div className="mt-4 border-t border-[var(--ed-border)] pt-4">
                            {trackedRegistration.not_found ? (
                                <p className="text-xs font-semibold text-rose-600">
                                    Nomor registrasi <span className="font-mono">{trackedRegistration.query}</span> tidak ditemukan. Periksa kembali penulisan kode registrasi Anda.
                                </p>
                            ) : (
                                <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--ed-border)] bg-[var(--ed-bg)] p-4 sm:flex-row sm:items-center">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-[var(--ed-accent)]">
                                                {trackedRegistration.registration_number}
                                            </span>
                                            {trackedRegistration.verification_status && (
                                                <StatusBadge status={trackedRegistration.verification_status} />
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-sm font-bold text-[var(--ed-text)]">
                                            {trackedRegistration.full_name} ({trackedRegistration.class})
                                            {trackedRegistration.team_name ? ` — Tim ${trackedRegistration.team_name}` : ''}
                                        </p>
                                        <p className="mt-0.5 text-xs text-[var(--ed-muted)]">
                                            Lomba: <strong>{trackedRegistration.competition_name}</strong>
                                            {trackedRegistration.event_name ? ` • ${trackedRegistration.event_name}` : ''}
                                        </p>
                                        {trackedRegistration.notes && (
                                            <p className="mt-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-700 dark:text-amber-300">
                                                Catatan: {trackedRegistration.notes}
                                            </p>
                                        )}
                                    </div>
                                    <span className="shrink-0 rounded-full border border-[var(--ed-border)] px-3 py-1 text-[11px] font-semibold text-[var(--ed-muted)]">
                                        {trackedRegistration.public_visibility ? 'Sudah Tayang di Daftar Publik' : 'Menunggu Publikasi Sekretaris'}
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* View Mode Switcher */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex rounded-xl border border-[#C9D3DE] bg-white p-1 shadow-sm">
                        <button
                            type="button"
                            onClick={() => setViewMode('class')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                viewMode === 'class'
                                    ? 'bg-sage-600 text-white shadow-sm'
                                    : 'text-[#34465B] hover:bg-[#E7ECF1]'
                            }`}
                        >
                            <Grid3X3 className="h-3.5 w-3.5" /> Rekap Per Kelas
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                viewMode === 'table'
                                    ? 'bg-sage-600 text-white shadow-sm'
                                    : 'text-[#34465B] hover:bg-[#E7ECF1]'
                            }`}
                        >
                            <List className="h-3.5 w-3.5" /> Daftar Peserta ({participants.total})
                        </button>
                    </div>

                    {viewMode === 'class' && (
                        <div className="flex items-center gap-1.5">
                            {['', 'X', 'XI', 'XII'].map((g) => (
                                <button
                                    key={g || 'all'}
                                    type="button"
                                    onClick={() => setGradeFilter(g)}
                                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                        gradeFilter === g
                                            ? 'bg-[#26354B] text-white'
                                            : 'border border-[#C9D3DE] bg-white text-[#34465B] hover:bg-[#E7ECF1]'
                                    }`}
                                >
                                    {g ? `Kelas ${g}` : 'Semua Tingkat'}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {viewMode === 'class' ? (
                    filteredRecap.length === 0 ? (
                        <EmptyState
                            title="Belum ada data kelas"
                            description="Rekap pendaftaran per kelas akan tampil di sini."
                        />
                    ) : (
                        <Card className="overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                        <tr>
                                            <th className="sticky left-0 z-10 bg-[#E7ECF1] px-5 py-3.5">Kelas</th>
                                            {competitions.map((comp) => (
                                                <th key={comp.id} className="min-w-[160px] px-4 py-3.5">
                                                    <Link
                                                        href={`/lomba/${comp.slug}`}
                                                        className="font-bold text-[#26354B] hover:text-sage-700 hover:underline"
                                                    >
                                                        {comp.name}
                                                    </Link>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#DCE3EA]">
                                        {filteredRecap.map((row) => (
                                            <tr key={row.id} className="hover:bg-[#F7F8FA]">
                                                <td className="sticky left-0 z-10 whitespace-nowrap border-r border-[#DCE3EA] bg-white px-5 py-3.5 font-bold text-[#26354B]">
                                                    {row.name}
                                                </td>
                                                {competitions.map((comp) => {
                                                    const cell = row.cells[comp.id];
                                                    if (!cell || cell.count === 0) {
                                                        return (
                                                            <td key={comp.id} className="px-4 py-3">
                                                                <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700">
                                                                    Belum Daftar
                                                                </span>
                                                            </td>
                                                        );
                                                    }

                                                    return (
                                                        <td key={comp.id} className="px-4 py-3">
                                                            <div className="space-y-1">
                                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                                    <CheckCircle2 className="h-3 w-3" />
                                                                    {cell.count}/{cell.max} Terdaftar
                                                                </span>
                                                                <p className="truncate text-[11px] text-[#34465B]">
                                                                    {cell.teams.join(', ')}
                                                                </p>
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    )
                ) : (
                    <>
                        <Card className="mb-6 p-4">
                            <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                                <div className="relative sm:col-span-6">
                                    <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                                    <Input
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari nama peserta, kelas (misal: X RPL 1), atau nama tim..."
                                        className="pl-10"
                                    />
                                </div>
                                <Select
                                    value={competitionId}
                                    onChange={(e) => setCompetitionId(e.target.value)}
                                    className="sm:col-span-4"
                                >
                                    <option value="">Semua Cabang Lomba</option>
                                    {competitions.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </Select>
                                <div className="flex gap-2 sm:col-span-2">
                                    <Button type="submit" className="flex-1">
                                        Cari Data
                                    </Button>
                                    {hasFilters && (
                                        <Button variant="ghost" onClick={resetFilter} title="Reset">
                                            <RotateCcw className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                            </form>
                        </Card>

                        {participants.data.length === 0 ? (
                            <EmptyState
                                title="Data peserta belum ditemukan"
                                description="Peserta yang baru mendaftar mungkin masih dalam proses verifikasi oleh Sekretaris OSIS."
                                action={
                                    <Link
                                        href="/lapor-kesalahan"
                                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-sage-600 px-4 text-xs font-semibold text-white hover:bg-sage-700"
                                    >
                                        Laporkan Data Belum Muncul
                                    </Link>
                                }
                            />
                        ) : (
                            <>
                                <Card className="hidden overflow-hidden sm:block">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                                <tr>
                                                    <th className="w-16 px-6 py-3.5">No.</th>
                                                    <th className="px-6 py-3.5">Nama Peserta</th>
                                                    <th className="px-6 py-3.5">Kelas</th>
                                                    <th className="px-6 py-3.5">Cabang Lomba</th>
                                                    <th className="px-6 py-3.5">Tim</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#DCE3EA]">
                                                {participants.data.map((p, idx) => (
                                                    <tr key={p.id} className="hover:bg-[#F7F8FA]">
                                                        <td className="tabular-nums px-6 py-3.5 text-xs text-[#718096]">
                                                            {(participants.from ?? 1) + idx}
                                                        </td>
                                                        <td className="px-6 py-3.5 font-semibold text-[#26354B]">
                                                            {p.full_name}
                                                        </td>
                                                        <td className="px-6 py-3.5 text-xs font-semibold text-sage-800">
                                                            {p.class}
                                                        </td>
                                                        <td className="px-6 py-3.5 text-xs text-[#34465B]">
                                                            {p.competition ? (
                                                                <Link
                                                                    href={`/lomba/${p.competition.slug}`}
                                                                    className="font-medium hover:text-sage-700 hover:underline"
                                                                >
                                                                    {p.competition.name}
                                                                </Link>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-3.5 text-xs text-[#718096]">
                                                            {p.team_name || '-'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card>

                                <div className="space-y-3 sm:hidden">
                                    {participants.data.map((p, idx) => (
                                        <Card key={p.id} className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-bold text-[#26354B]">
                                                        {(participants.from ?? 1) + idx}. {p.full_name}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-[#34465B]">
                                                        {p.competition?.name || '-'}
                                                        {p.team_name ? ` • Tim ${p.team_name}` : ''}
                                                    </p>
                                                </div>
                                                <span className="rounded-full bg-sage-50 px-2.5 py-0.5 text-xs font-bold text-sage-800">
                                                    {p.class}
                                                </span>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </>
                        )}

                        <Pagination links={participants.links} />
                    </>
                )}
            </div>
        </PublicLayout>
    );
}
