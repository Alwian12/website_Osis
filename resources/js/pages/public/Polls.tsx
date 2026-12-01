import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { CheckCircle2, Clock, Sparkles, Vote, Users } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { ShareButtons } from '@/components/ShareButtons';
import { SharedPageProps } from '@/types';
import { formatDateTime } from '@/lib/utils';

interface PublicPollOption {
    id: number;
    label: string;
    votes_count: number;
    percent: number;
}

interface PublicPollItem {
    id: number;
    title: string;
    description?: string | null;
    is_open: boolean;
    ends_at?: string | null;
    total_votes: number;
    my_option_id?: number | null;
    options: PublicPollOption[];
}

export default function PublicPolls({ polls }: { polls: PublicPollItem[] }) {
    const { props } = usePage<SharedPageProps>();
    const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});
    const [submittingId, setSubmittingId] = useState<number | null>(null);

    const submitVote = (pollId: number) => {
        const optionId = selectedMap[pollId];
        if (!optionId) return;
        setSubmittingId(pollId);
        router.post(
            `/polling/${pollId}/vote`,
            { poll_option_id: optionId },
            {
                preserveScroll: true,
                onFinish: () => setSubmittingId(null),
            }
        );
    };

    return (
        <PublicLayout>
            <Head title="Polling & Jajak Pendapat Siswa — OSIS SMKN 1 Air Putih" />

            <section className="bg-midnight-hero border-b border-white/10 py-14 text-white">
                <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#F4C430]/35 bg-[#F4C430]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#F4C430]">
                        <Sparkles className="h-3 w-3" /> Suara Siswa SMKN 1 Air Putih
                    </span>
                    <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                        Polling &amp; Jajak Pendapat Siswa
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-slate-300">
                        Ikut tentukan agenda, cabang lomba, dan tema kegiatan OSIS SMK Negeri 1 Air Putih. Setiap
                        perangkat dapat memberikan 1 suara dan langsung melihat hasil real-time.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                {props.flash?.success && (
                    <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{props.flash.success}</span>
                    </div>
                )}

                {props.flash?.error && (
                    <div className="mb-6 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">
                        {props.flash.error}
                    </div>
                )}

                {polls.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-12 text-center">
                        <Vote className="mx-auto h-10 w-10 text-[var(--ed-muted)]" />
                        <h2 className="font-display mt-3 text-lg font-bold text-[var(--ed-text)]">
                            Belum ada polling siswa saat ini
                        </h2>
                        <p className="mt-1 text-sm text-[var(--ed-muted)]">
                            Nantikan jajak pendapat terbaru dari OSIS SMK Negeri 1 Air Putih!
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {polls.map((poll) => {
                            const hasVoted = Boolean(poll.my_option_id);
                            const showResults = hasVoted || !poll.is_open;

                            return (
                                <div
                                    key={poll.id}
                                    className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 sm:p-8"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase ${
                                                poll.is_open
                                                    ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                    : 'border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] text-[var(--ed-muted)]'
                                            }`}
                                        >
                                            <Vote className="h-3 w-3" />
                                            {poll.is_open ? 'Polling Dibuka' : 'Polling Ditutup'}
                                        </span>
                                        <div className="flex items-center gap-4 text-xs text-[var(--ed-muted)]">
                                            <span className="inline-flex items-center gap-1 font-mono font-semibold">
                                                <Users className="h-3.5 w-3.5" /> {poll.total_votes} Suara
                                            </span>
                                            {poll.ends_at && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" /> Tutup: {formatDateTime(poll.ends_at)}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <h2 className="font-display mt-3 text-xl font-extrabold text-[var(--ed-text)] sm:text-2xl">
                                        {poll.title}
                                    </h2>
                                    {poll.description && (
                                        <p className="mt-1.5 text-sm text-[var(--ed-muted)]">{poll.description}</p>
                                    )}

                                    <div className="mt-6 space-y-3">
                                        {poll.options.map((opt) => {
                                            const isChosen = poll.my_option_id === opt.id;
                                            const isPicked = selectedMap[poll.id] === opt.id;

                                            if (showResults) {
                                                return (
                                                    <div
                                                        key={opt.id}
                                                        className={`relative overflow-hidden rounded-xl border p-4 ${
                                                            isChosen
                                                                ? 'border-[#F4C430] bg-[#F4C430]/10'
                                                                : 'border-[var(--ed-border)] bg-[var(--ed-bg)]'
                                                        }`}
                                                    >
                                                        <div
                                                            className="pointer-events-none absolute inset-y-0 left-0 bg-[#F4C430]/20 transition-all duration-500"
                                                            style={{ width: `${opt.percent}%` }}
                                                        />
                                                        <div className="relative flex items-center justify-between gap-3">
                                                            <div className="flex items-center gap-2">
                                                                {isChosen && (
                                                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                                                )}
                                                                <span className="text-sm font-bold text-[var(--ed-text)]">
                                                                    {opt.label}
                                                                </span>
                                                            </div>
                                                            <span className="shrink-0 font-mono text-xs font-bold text-[var(--ed-text)]">
                                                                {opt.percent}% ({opt.votes_count})
                                                            </span>
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            return (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedMap((prev) => ({ ...prev, [poll.id]: opt.id }))
                                                    }
                                                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${
                                                        isPicked
                                                            ? 'border-[#F4C430] bg-[#F4C430]/15 ring-1 ring-[#F4C430]'
                                                            : 'border-[var(--ed-border)] bg-[var(--ed-bg)] hover:border-[#F4C430]/60'
                                                    }`}
                                                >
                                                    <span className="text-sm font-semibold text-[var(--ed-text)]">
                                                        {opt.label}
                                                    </span>
                                                    <span
                                                        className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                                                            isPicked
                                                                ? 'border-[#F4C430] bg-[#F4C430]'
                                                                : 'border-[var(--ed-muted)]'
                                                        }`}
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ed-border)] pt-4">
                                        {!showResults ? (
                                            <button
                                                type="button"
                                                disabled={!selectedMap[poll.id] || submittingId === poll.id}
                                                onClick={() => submitVote(poll.id)}
                                                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F4C430] px-5 text-xs font-bold uppercase tracking-wider text-[#0B0D0E] transition hover:bg-[#e5b520] disabled:opacity-50"
                                            >
                                                <Vote className="h-4 w-4" />
                                                {submittingId === poll.id ? 'Mengirim Suara...' : 'Kirim Pilihan Saya'}
                                            </button>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                                <CheckCircle2 className="h-4 w-4" />
                                                {hasVoted
                                                    ? 'Suara Anda sudah tercatat. Terima kasih sudah berpartisipasi!'
                                                    : 'Polling telah berakhir — hasil akhir ditampilkan.'}
                                            </span>
                                        )}

                                        <ShareButtons title={`Polling OSIS: ${poll.title}`} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

