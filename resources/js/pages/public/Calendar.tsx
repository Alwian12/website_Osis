import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ArrowUpRight, Sparkles } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { formatDate } from '@/lib/utils';

interface CalendarAgendaItem {
    id: string;
    type: 'event' | 'program' | 'competition';
    title: string;
    date: string;
    end_date?: string | null;
    subtitle: string;
    badge: string;
    href: string;
}

const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const TYPE_STYLE: Record<CalendarAgendaItem['type'], { dot: string; pill: string; border: string }> = {
    event: {
        dot: 'bg-[#F4C430]',
        pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
        border: 'border-l-[#F4C430]',
    },
    program: {
        dot: 'bg-emerald-500',
        pill: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
        border: 'border-l-emerald-500',
    },
    competition: {
        dot: 'bg-sky-500',
        pill: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
        border: 'border-l-sky-500',
    },
};

export default function PublicCalendar({ items }: { items: CalendarAgendaItem[] }) {
    const today = new Date();
    const [year, setYear] = useState(today.getFullYear());
    const [month, setMonth] = useState(today.getMonth()); // 0-indexed
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [typeFilter, setTypeFilter] = useState<'all' | CalendarAgendaItem['type']>('all');

    const filteredItems = useMemo(
        () => (typeFilter === 'all' ? items : items.filter((i) => i.type === typeFilter)),
        [items, typeFilter]
    );

    const prevMonth = () => {
        if (month === 0) {
            setMonth(11);
            setYear((y) => y - 1);
        } else {
            setMonth((m) => m - 1);
        }
        setSelectedDate(null);
    };

    const nextMonth = () => {
        if (month === 11) {
            setMonth(0);
            setYear((y) => y + 1);
        } else {
            setMonth((m) => m + 1);
        }
        setSelectedDate(null);
    };

    const goToday = () => {
        setYear(today.getFullYear());
        setMonth(today.getMonth());
        setSelectedDate(null);
    };

    // Build calendar cells (Monday-first)
    const cells = useMemo(() => {
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startOffset = (firstDay.getDay() + 6) % 7; // 0 = Monday
        const result: Array<{ dateStr: string | null; dayNum: number | null }> = [];

        for (let i = 0; i < startOffset; i++) {
            result.push({ dateStr: null, dayNum: null });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            const mm = String(month + 1).padStart(2, '0');
            const dd = String(d).padStart(2, '0');
            result.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
        }
        return result;
    }, [year, month]);

    const itemsByDate = useMemo(() => {
        const map = new Map<string, CalendarAgendaItem[]>();
        filteredItems.forEach((item) => {
            const list = map.get(item.date) || [];
            list.push(item);
            map.set(item.date, list);
        });
        return map;
    }, [filteredItems]);

    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const monthAgenda = useMemo(() => {
        if (selectedDate) {
            return filteredItems.filter((i) => i.date === selectedDate);
        }
        return filteredItems.filter((i) => i.date.startsWith(monthPrefix));
    }, [filteredItems, selectedDate, monthPrefix]);

    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return (
        <PublicLayout>
            <Head title="Kalender Agenda OSIS — SMKN 1 Air Putih" />

            {/* Dark Editorial Header Banner */}
            <section className="bg-midnight-hero border-b border-white/10 py-14 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#F4C430]/35 bg-[#F4C430]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#F4C430]">
                        <Sparkles className="h-3 w-3" /> Agenda Terpadu Sekolah
                    </span>
                    <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                        Kalender Agenda OSIS
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-slate-300">
                        Pantau seluruh jadwal kegiatan OSIS, target program kerja sekbid, dan pembukaan pendaftaran
                        perlombaan SMK Negeri 1 Air Putih dalam satu kalender bulanan.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                {/* Filter Chips & Month Controls */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {[
                            { key: 'all', label: 'Semua Agenda' },
                            { key: 'event', label: 'Kegiatan OSIS' },
                            { key: 'program', label: 'Program Kerja' },
                            { key: 'competition', label: 'Pendaftaran Lomba' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setTypeFilter(tab.key as 'all' | CalendarAgendaItem['type'])}
                                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                                    typeFilter === tab.key
                                        ? 'border-[#F4C430] bg-[#F4C430] text-[#0B0D0E]'
                                        : 'border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] hover:border-[#F4C430]/60'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={prevMonth}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] transition hover:border-[#F4C430]"
                            aria-label="Bulan sebelumnya"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={goToday}
                            className="inline-flex h-9 items-center rounded-lg border border-[var(--ed-border)] bg-[var(--ed-surface)] px-4 font-display text-sm font-bold text-[var(--ed-text)] transition hover:border-[#F4C430]"
                        >
                            {MONTH_NAMES[month]} {year}
                        </button>
                        <button
                            type="button"
                            onClick={nextMonth}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] transition hover:border-[#F4C430]"
                            aria-label="Bulan berikutnya"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Calendar Grid */}
                    <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-4 sm:p-5 lg:col-span-8">
                        <div className="mb-2 grid grid-cols-7 gap-1 text-center font-mono text-[11px] font-bold uppercase text-[var(--ed-muted)]">
                            {DAY_NAMES.map((d) => (
                                <div key={d} className="py-1.5">
                                    {d}
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1.5">
                            {cells.map((cell, idx) => {
                                if (!cell.dateStr || !cell.dayNum) {
                                    return <div key={`empty-${idx}`} className="min-h-[76px] rounded-xl bg-[var(--ed-surface-alt)]/40" />;
                                }
                                const dayItems = itemsByDate.get(cell.dateStr) || [];
                                const isToday = cell.dateStr === todayStr;
                                const isSelected = cell.dateStr === selectedDate;

                                return (
                                    <button
                                        key={cell.dateStr}
                                        type="button"
                                        onClick={() =>
                                            setSelectedDate(isSelected ? null : cell.dateStr)
                                        }
                                        className={`flex min-h-[76px] flex-col items-start rounded-xl border p-2 text-left transition ${
                                            isSelected
                                                ? 'border-[#F4C430] bg-[#F4C430]/10 ring-1 ring-[#F4C430]'
                                                : isToday
                                                  ? 'border-[#F4C430]/70 bg-[var(--ed-surface-alt)]'
                                                  : 'border-[var(--ed-border)] bg-[var(--ed-bg)] hover:border-[#F4C430]/50'
                                        }`}
                                    >
                                        <span
                                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${
                                                isToday
                                                    ? 'bg-[#F4C430] text-[#0B0D0E]'
                                                    : 'text-[var(--ed-text)]'
                                            }`}
                                        >
                                            {cell.dayNum}
                                        </span>
                                        {dayItems.length > 0 && (
                                            <div className="mt-1.5 flex w-full flex-col gap-1">
                                                <div className="flex flex-wrap gap-1">
                                                    {dayItems.slice(0, 4).map((ev) => (
                                                        <span
                                                            key={ev.id}
                                                            className={`h-2 w-2 rounded-full ${TYPE_STYLE[ev.type].dot}`}
                                                            title={ev.title}
                                                        />
                                                    ))}
                                                </div>
                                                <p className="hidden truncate text-[10px] font-semibold text-[var(--ed-text)] sm:block">
                                                    {dayItems[0].title}
                                                </p>
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Agenda Sidebar List */}
                    <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-5 lg:col-span-4">
                        <div className="flex items-center justify-between border-b border-[var(--ed-border)] pb-3">
                            <div>
                                <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--ed-text)]">
                                    <CalendarIcon className="h-4 w-4 text-[var(--ed-accent)]" />
                                    {selectedDate ? formatDate(selectedDate) : `Agenda ${MONTH_NAMES[month]} ${year}`}
                                </h2>
                                <p className="mt-0.5 text-xs text-[var(--ed-muted)]">
                                    {monthAgenda.length} agenda terjadwal
                                </p>
                            </div>
                            {selectedDate && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedDate(null)}
                                    className="text-xs font-semibold text-[var(--ed-accent)] hover:underline"
                                >
                                    Lihat 1 Bulan
                                </button>
                            )}
                        </div>

                        {monthAgenda.length === 0 ? (
                            <div className="py-10 text-center">
                                <p className="text-sm font-semibold text-[var(--ed-text)]">
                                    Tidak ada agenda pada periode ini
                                </p>
                                <p className="mt-1 text-xs text-[var(--ed-muted)]">
                                    Pilih bulan lain atau klik tombol "Bulan Ini" untuk kembali.
                                </p>
                            </div>
                        ) : (
                            <div className="mt-4 space-y-3">
                                {monthAgenda.map((item) => (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        className={`block rounded-xl border border-[var(--ed-border)] border-l-4 bg-[var(--ed-bg)] p-3.5 transition hover:border-[#F4C430]/60 ${TYPE_STYLE[item.type].border}`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${TYPE_STYLE[item.type].pill}`}
                                            >
                                                {item.badge}
                                            </span>
                                            <span className="font-mono text-[10px] text-[var(--ed-muted)]">
                                                {formatDate(item.date)}
                                            </span>
                                        </div>
                                        <p className="mt-2 flex items-center justify-between gap-2 text-sm font-bold text-[var(--ed-text)]">
                                            <span>{item.title}</span>
                                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ed-muted)]" />
                                        </p>
                                        <p className="mt-1 text-xs text-[var(--ed-muted)]">{item.subtitle}</p>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </PublicLayout>
    );
}

