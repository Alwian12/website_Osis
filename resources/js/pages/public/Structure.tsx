import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Award, Crown, Shield, Users, X } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { EmptyState, Select } from '@/components/ui/primitives';
import { Reveal } from '@/components/shared/MotionPrimitives';
import { cn, storageUrl } from '@/lib/utils';
import {
    DEFAULT_SCHOOL_LEADERSHIP,
    resolveLeaderPhoto,
    SchoolLeaderItem,
} from '@/lib/schoolLeadership';

interface Officer {
    id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    hobby?: string | null;
    photo?: string | null;
    responsibilities?: string | null;
}

interface Division {
    id: number;
    name: string;
    slug?: string;
    description?: string | null;
    officers: Officer[];
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'OS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function OfficerPortraitCard({
    officer,
    tier = 'member',
    onSelect,
}: {
    officer: Officer;
    tier?: 'leader' | 'core' | 'head' | 'member';
    onSelect: (o: Officer) => void;
}) {
    const photo = storageUrl(officer.photo);
    const isFeatured = tier === 'leader' || tier === 'head';

    return (
        <button
            type="button"
            onClick={() => onSelect(officer)}
            className={cn(
                'group relative flex w-full flex-col overflow-hidden rounded-2xl text-left transition-all duration-200 hover:-translate-y-1',
                tier === 'leader'
                    ? 'border-2 border-[#B5A58A]/70 bg-[#26354B] text-[#F7F8FA] shadow-elevated'
                    : tier === 'head'
                      ? 'border border-[#B5A58A]/60 bg-[#F7F8FA] text-[#26354B] shadow-soft'
                      : 'border border-[#CFD8E2] bg-[#F7F8FA] text-[#26354B] shadow-card hover:shadow-elevated'
            )}
        >
            {/* 3:4 Portrait Photo Frame */}
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#26354B]">
                {photo ? (
                    <img
                        src={photo}
                        alt={officer.full_name}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                ) : (
                    <div
                        className={cn(
                            'relative flex h-full w-full flex-col items-center justify-center p-4',
                            tier === 'leader'
                                ? 'bg-gradient-to-b from-[#34465B] via-[#26354B] to-[#1B2738]'
                                : 'bg-gradient-to-b from-[#607D9B]/35 via-[#34465B] to-[#26354B]'
                        )}
                    >
                        <img
                            src="/images/logo-osis.png"
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute h-28 w-28 object-contain opacity-[0.07]"
                        />
                        <div
                            className={cn(
                                'relative flex items-center justify-center rounded-full border font-extrabold tracking-wide shadow-md',
                                isFeatured
                                    ? 'h-20 w-20 border-[#B5A58A]/60 bg-[#26354B]/80 text-2xl text-[#F7F8FA]'
                                    : 'h-16 w-16 border-white/20 bg-[#26354B]/75 text-lg text-[#F7F8FA]'
                            )}
                        >
                            {getInitials(officer.full_name)}
                        </div>
                        <span className="relative mt-3 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-[#DCE3EA]/80">
                            Potret Pengurus
                        </span>
                    </div>
                )}

                {/* Subtle Top Role Badge */}
                {tier === 'leader' && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#26354B]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B5A58A] ring-1 ring-[#B5A58A]/50 backdrop-blur-sm">
                        <Crown className="h-3 w-3" /> Pimpinan OSIS
                    </span>
                )}
                {tier === 'head' && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#26354B]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B5A58A] ring-1 ring-[#B5A58A]/40 backdrop-blur-sm">
                        <Award className="h-3 w-3" /> Ketua Bidang
                    </span>
                )}
            </div>

            {/* Identity Strip */}
            <div className={cn('flex flex-1 flex-col justify-between p-4', tier === 'leader' ? 'bg-[#26354B]' : 'bg-[#F7F8FA]')}>
                <div>
                    <p
                        className={cn(
                            'text-[11px] font-bold uppercase tracking-wider',
                            tier === 'leader' ? 'text-[#B5A58A]' : 'text-[#607D9B]'
                        )}
                    >
                        {officer.position_title}
                    </p>
                    <h3
                        className={cn(
                            'mt-1 line-clamp-2 font-extrabold leading-snug',
                            tier === 'leader' ? 'text-base text-[#F7F8FA]' : 'text-sm text-[#26354B]'
                        )}
                    >
                        {officer.full_name}
                    </h3>
                    {officer.class_name && (
                        <p className={cn('mt-1 text-[11px]', tier === 'leader' ? 'text-[#DCE3EA]/75' : 'text-[#718096]')}>
                            Kelas {officer.class_name}
                        </p>
                    )}
                </div>
            </div>
        </button>
    );
}

export default function PublicStructure({
    periods,
    selectedPeriod,
    divisions,
    schoolLeaders = [],
}: {
    periods: Array<{ id: number; name: string; theme?: string | null; is_current: boolean }>;
    selectedPeriod?: { id: number; name: string; theme?: string | null } | null;
    divisions: Division[];
    schoolLeaders?: SchoolLeaderItem[];
}) {
    const activeLeaders = schoolLeaders.length > 0 ? schoolLeaders : DEFAULT_SCHOOL_LEADERSHIP;
    const [selectedOfficer, setSelectedOfficer] = useState<{ officer: Officer; divisionName: string } | null>(null);

    const populatedDivisions = useMemo(() => divisions.filter((d) => d.officers.length > 0), [divisions]);

    // Identify Pengurus Inti (first division or name containing 'Inti' / 'BPH')
    const intiDivision = useMemo(
        () =>
            populatedDivisions.find((d) => /inti|bph/i.test(d.name)) ||
            populatedDivisions[0] ||
            null,
        [populatedDivisions]
    );

    const sekbidDivisions = useMemo(
        () => populatedDivisions.filter((d) => !intiDivision || d.id !== intiDivision.id),
        [populatedDivisions, intiDivision]
    );

    // Split Pengurus Inti into tiered hierarchy:
    // Row 1: Ketua & Wakil Ketua
    // Row 2 Left: Sekretaris Umum + Anggota Sekretaris
    // Row 2 Right: Bendahara Umum + Anggota Bendahara
    const intiTiers = useMemo(() => {
        if (!intiDivision) return { leaders: [], secretaries: [], treasurers: [], others: [] };
        const leaders: Officer[] = [];
        const secretaries: Officer[] = [];
        const treasurers: Officer[] = [];
        const others: Officer[] = [];

        intiDivision.officers.forEach((o) => {
            const pos = o.position_title.toLowerCase();
            if (pos.includes('ketua')) {
                leaders.push(o);
            } else if (pos.includes('sekretaris')) {
                secretaries.push(o);
            } else if (pos.includes('bendahara')) {
                treasurers.push(o);
            } else {
                others.push(o);
            }
        });

        return { leaders, secretaries, treasurers, others };
    }, [intiDivision]);

    const totalOfficers = useMemo(
        () => populatedDivisions.reduce((sum, d) => sum + d.officers.length, 0),
        [populatedDivisions]
    );

    return (
        <PublicLayout>
            <Head title="Struktur Organisasi" />

            {/* Editorial Slate Navy Header Banner */}
            <section className="bg-midnight-hero border-b border-[#B5A58A]/25 text-[#F7F8FA]">
                <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                        <div>
                            <span className="inline-flex items-center gap-2 rounded-full border border-[#B5A58A]/40 bg-[#B5A58A]/10 px-3.5 py-1 text-xs font-semibold text-[#B5A58A]">
                                <Shield className="h-3.5 w-3.5" />
                                Kepengurusan Resmi • {totalOfficers} Pengurus Aktif
                            </span>
                            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#F7F8FA] sm:text-4xl">
                                Struktur Organisasi OSIS {selectedPeriod ? `Periode ${selectedPeriod.name}` : ''}
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm text-[#DCE3EA]/80">
                                {selectedPeriod?.theme ||
                                    'Bagan hierarki kepengurusan OSIS SMK Negeri 1 Air Putih dari Pengurus Inti hingga seluruh Seksi Bidang.'}
                            </p>
                        </div>

                        {periods.length > 1 && (
                            <div className="w-full md:w-56">
                                <Select
                                    value={selectedPeriod?.id || ''}
                                    onChange={(e) => router.get('/struktur', { period_id: e.target.value })}
                                    className="border-white/20 bg-[#34465B] text-[#F7F8FA]"
                                >
                                    {periods.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            Periode {p.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        )}
                    </div>

                    {/* Quick Jump Anchor Pills */}
                    {populatedDivisions.length > 1 && (
                        <div className="mt-8 flex flex-wrap gap-2">
                            <a
                                href="#pimpinan-sekolah"
                                className="rounded-full border border-[#F4C430]/50 bg-[#F4C430]/15 px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A] transition hover:bg-[#F4C430]/25"
                            >
                                Pimpinan &amp; Pembina
                            </a>
                            {populatedDivisions.map((div, idx) => (
                                <a
                                    key={div.id}
                                    href={`#divisi-${div.id}`}
                                    className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#F7F8FA] transition hover:border-[#B5A58A]/60 hover:bg-[#607D9B]"
                                >
                                    {idx === 0 ? 'Pengurus Inti' : `Sekbid ${idx}`}
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                {/* ============================================================
                    PUNCAK BAGAN: PIMPINAN & PEMBINA SEKOLAH
                   ============================================================ */}
                <section id="pimpinan-sekolah" className="mb-12 scroll-mt-24">
                    <Reveal>
                        <div className="mb-8 text-center">
                            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--ed-accent)]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#F4C430]" />
                                Pelindung, Pengarah &amp; Pembina
                            </span>
                            <h2 className="mt-2 text-2xl font-extrabold text-[var(--ed-text)] sm:text-3xl">
                                Pimpinan &amp; Pembina Sekolah
                            </h2>
                            <p className="mx-auto mt-1.5 max-w-xl text-sm text-[var(--ed-text-2)]">
                                Penanggung jawab dan pembina resmi Organisasi Siswa Intra Sekolah SMK Negeri 1 Air Putih.
                            </p>
                        </div>

                        <div className="flex flex-col items-center">
                            {/* Tingkat 1: Kepala Sekolah */}
                            {activeLeaders[0] && (() => {
                                const kepsek = activeLeaders[0];
                                const photo = resolveLeaderPhoto(kepsek.photo);
                                return (
                                    <div className="w-full max-w-[270px] overflow-hidden rounded-2xl border-2 border-[#F4C430]/60 bg-[var(--ed-surface)] shadow-soft">
                                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--ed-surface-alt)]">
                                            {photo ? (
                                                <img
                                                    src={photo}
                                                    alt={`${kepsek.role_title} — ${kepsek.full_name}`}
                                                    loading="lazy"
                                                    decoding="async"
                                                    className="h-full w-full object-cover object-top"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-[var(--ed-muted)]">
                                                    {getInitials(kepsek.full_name)}
                                                </div>
                                            )}
                                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#F4C430] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#101828]">
                                                <Crown className="h-3 w-3" /> {kepsek.role_title}
                                            </span>
                                        </div>
                                        <div className="p-4 text-center">
                                            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ed-accent)]">
                                                {kepsek.tier_label}
                                            </p>
                                            <h3 className="mt-1 text-base font-bold text-[var(--ed-text)]">
                                                {kepsek.full_name}
                                            </h3>
                                            {kepsek.unit && (
                                                <p className="mt-0.5 text-xs text-[var(--ed-text-2)]">{kepsek.unit}</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Garis Bagan Turun dari Kepsek ke Kesiswaan & Pembina */}
                            {activeLeaders.length > 1 && (
                                <>
                                    <div className="flex flex-col items-center">
                                        <div className="h-8 w-0.5 bg-[#8FA4B8]" />
                                        <div className="hidden h-0.5 w-[310px] bg-[#8FA4B8] sm:block" />
                                    </div>

                                    {/* Tingkat 2: Waka Kesiswaan & Pembina OSIS */}
                                    <div
                                        className={cn(
                                            'grid w-full gap-6',
                                            activeLeaders.length === 2
                                                ? 'max-w-[270px] grid-cols-1'
                                                : activeLeaders.length === 3
                                                  ? 'max-w-xl grid-cols-1 sm:grid-cols-2'
                                                  : 'max-w-4xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                        )}
                                    >
                                        {activeLeaders.slice(1).map((leader, idx) => {
                                            const photo = resolveLeaderPhoto(leader.photo);
                                            return (
                                                <div key={leader.id ?? leader.role_key ?? idx} className="flex flex-col items-center">
                                                    <div className="hidden h-5 w-0.5 bg-[#8FA4B8] sm:block" />
                                                    <div className="w-full max-w-[260px] overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] shadow-card">
                                                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--ed-surface-alt)]">
                                                            {photo ? (
                                                                <img
                                                                    src={photo}
                                                                    alt={`${leader.role_title} — ${leader.full_name}`}
                                                                    loading="lazy"
                                                                    decoding="async"
                                                                    className="h-full w-full object-cover object-top"
                                                                />
                                                            ) : (
                                                                <div className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-[var(--ed-muted)]">
                                                                    {getInitials(leader.full_name)}
                                                                </div>
                                                            )}
                                                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#1E3A5F] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                                                <Shield className="h-3 w-3" /> {leader.role_title}
                                                            </span>
                                                        </div>
                                                        <div className="p-4 text-center">
                                                            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ed-accent)]">
                                                                {leader.tier_label}
                                                            </p>
                                                            <h3 className="mt-1 text-base font-bold text-[var(--ed-text)]">
                                                                {leader.full_name}
                                                            </h3>
                                                            {leader.unit && (
                                                                <p className="mt-0.5 text-xs text-[var(--ed-text-2)]">{leader.unit}</p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            )}

                            {/* Garis Bagan Turun Menuju Badan Pengurus Harian OSIS */}
                            <div className="mt-2 flex flex-col items-center">
                                <div className="h-10 w-0.5 bg-gradient-to-b from-[#8FA4B8] to-[#F4C430]" />
                                <span className="rounded-full border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ed-text-2)]">
                                    Garis Koordinasi &amp; Pembinaan OSIS
                                </span>
                                <div className="h-6 w-0.5 bg-[#8FA4B8]" />
                            </div>
                        </div>
                    </Reveal>
                </section>

                {populatedDivisions.length === 0 ? (
                    <EmptyState
                        title="Struktur pengurus belum dipublikasikan"
                        description="Susunan pengurus OSIS untuk periode ini akan segera ditampilkan."
                    />
                ) : (
                    <div className="space-y-16">
                        {/* ============================================================
                            BAGAN 1: PENGURUS INTI (HIERARKI DARI ATAS KE BAWAH)
                           ============================================================ */}
                        {intiDivision && (
                            <section id={`divisi-${intiDivision.id}`} className="scroll-mt-24">
                                <Reveal>
                                    <div className="mb-8 text-center">
                                        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#607D9B]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#B5A58A]" />
                                            Badan Pengurus Harian
                                        </span>
                                        <h2 className="mt-2 text-2xl font-extrabold text-[#26354B] sm:text-3xl">
                                            {intiDivision.name}
                                        </h2>
                                        {intiDivision.description && (
                                            <p className="mx-auto mt-1.5 max-w-xl text-sm text-[#718096]">
                                                {intiDivision.description}
                                            </p>
                                        )}
                                    </div>
                                </Reveal>

                                {/* LEVEL 1: KETUA & WAKIL KETUA OSIS */}
                                {intiTiers.leaders.length > 0 && (
                                    <div className="flex flex-col items-center">
                                        <div
                                            className={cn(
                                                'grid w-full gap-6',
                                                intiTiers.leaders.length === 1
                                                    ? 'max-w-[270px] grid-cols-1'
                                                    : 'max-w-xl grid-cols-1 sm:grid-cols-2'
                                            )}
                                        >
                                            {intiTiers.leaders.map((leader) => (
                                                <Reveal key={leader.id}>
                                                    <OfficerPortraitCard
                                                        officer={leader}
                                                        tier="leader"
                                                        onSelect={(o) =>
                                                            setSelectedOfficer({
                                                                officer: o,
                                                                divisionName: intiDivision.name,
                                                            })
                                                        }
                                                    />
                                                </Reveal>
                                            ))}
                                        </div>

                                        {/* Vertical Org-Chart Connector Line */}
                                        {(intiTiers.secretaries.length > 0 || intiTiers.treasurers.length > 0) && (
                                            <div className="flex flex-col items-center">
                                                <div className="h-10 w-0.5 bg-[#8FA4B8]" />
                                                <div className="hidden h-0.5 w-[520px] max-w-[70vw] bg-[#8FA4B8] lg:block" />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* LEVEL 2: CABANG SEKRETARIS & CABANG BENDAHARA */}
                                {(intiTiers.secretaries.length > 0 || intiTiers.treasurers.length > 0) && (
                                    <div className="mt-2 grid grid-cols-1 gap-8 lg:grid-cols-2">
                                        {/* Branch A: Sekretaris */}
                                        {intiTiers.secretaries.length > 0 && (
                                            <Reveal className="flex flex-col items-center">
                                                <div className="hidden h-6 w-0.5 bg-[#8FA4B8] lg:block" />
                                                <div className="w-full rounded-3xl border border-[#CFD8E2] bg-[#F7F8FA] p-6 shadow-card">
                                                    <div className="mb-5 flex items-center justify-between border-b border-[#DCE3EA] pb-3">
                                                        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#26354B]">
                                                            Jajaran Kesekretariatan
                                                        </h3>
                                                        <span className="rounded-full bg-[#DCE3EA] px-2.5 py-0.5 text-[11px] font-bold text-[#34465B]">
                                                            {intiTiers.secretaries.length} Pengurus
                                                        </span>
                                                    </div>
                                                    {/* Top: Sekretaris Umum */}
                                                    <div className="mx-auto max-w-[230px]">
                                                        <OfficerPortraitCard
                                                            officer={intiTiers.secretaries[0]}
                                                            tier="head"
                                                            onSelect={(o) =>
                                                                setSelectedOfficer({
                                                                    officer: o,
                                                                    divisionName: intiDivision.name,
                                                                })
                                                            }
                                                        />
                                                    </div>
                                                    {intiTiers.secretaries.length > 1 && (
                                                        <>
                                                            <div className="mx-auto h-6 w-0.5 bg-[#B8C5D3]" />
                                                            <div className="grid grid-cols-2 gap-4">
                                                                {intiTiers.secretaries.slice(1).map((o) => (
                                                                    <OfficerPortraitCard
                                                                        key={o.id}
                                                                        officer={o}
                                                                        tier="core"
                                                                        onSelect={(sel) =>
                                                                            setSelectedOfficer({
                                                                                officer: sel,
                                                                                divisionName: intiDivision.name,
                                                                            })
                                                                        }
                                                                    />
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </Reveal>
                                        )}

                                        {/* Branch B: Bendahara */}
                                        {intiTiers.treasurers.length > 0 && (
                                            <Reveal delay={0.08} className="flex flex-col items-center">
                                                <div className="hidden h-6 w-0.5 bg-[#8FA4B8] lg:block" />
                                                <div className="w-full rounded-3xl border border-[#CFD8E2] bg-[#F7F8FA] p-6 shadow-card">
                                                    <div className="mb-5 flex items-center justify-between border-b border-[#DCE3EA] pb-3">
                                                        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#26354B]">
                                                            Jajaran Kebendaharaan
                                                        </h3>
                                                        <span className="rounded-full bg-[#DCE3EA] px-2.5 py-0.5 text-[11px] font-bold text-[#34465B]">
                                                            {intiTiers.treasurers.length} Pengurus
                                                        </span>
                                                    </div>
                                                    {/* Top: Bendahara Umum */}
                                                    <div className="mx-auto max-w-[230px]">
                                                        <OfficerPortraitCard
                                                            officer={intiTiers.treasurers[0]}
                                                            tier="head"
                                                            onSelect={(o) =>
                                                                setSelectedOfficer({
                                                                    officer: o,
                                                                    divisionName: intiDivision.name,
                                                                })
                                                            }
                                                        />
                                                    </div>
                                                    {intiTiers.treasurers.length > 1 && (
                                                        <>
                                                            <div className="mx-auto h-6 w-0.5 bg-[#B8C5D3]" />
                                                            <div className="grid grid-cols-2 gap-4">
                                                                {intiTiers.treasurers.slice(1).map((o) => (
                                                                    <OfficerPortraitCard
                                                                        key={o.id}
                                                                        officer={o}
                                                                        tier="core"
                                                                        onSelect={(sel) =>
                                                                            setSelectedOfficer({
                                                                                officer: sel,
                                                                                divisionName: intiDivision.name,
                                                                            })
                                                                        }
                                                                    />
                                                                ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </Reveal>
                                        )}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* ============================================================
                            BAGAN 2: SEKSI BIDANG 1 s.d. 6 (KETUA DI ATAS → ANGGOTA DI BAWAH)
                           ============================================================ */}
                        {sekbidDivisions.length > 0 && (
                            <div className="space-y-12">
                                <div className="text-center">
                                    <div className="mx-auto mb-4 h-10 w-0.5 bg-[#8FA4B8]" />
                                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#607D9B]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#B5A58A]" />
                                        Seksi Bidang OSIS
                                    </span>
                                    <h2 className="mt-2 text-2xl font-extrabold text-[#26354B] sm:text-3xl">
                                        Jajaran Seksi Bidang (Sekbid 1 — {sekbidDivisions.length})
                                    </h2>
                                </div>

                                {sekbidDivisions.map((div, index) => {
                                    const head =
                                        div.officers.find((o) => /ketua|koordinator/i.test(o.position_title)) ||
                                        div.officers[0];
                                    const members = div.officers.filter((o) => o.id !== head.id);

                                    return (
                                        <Reveal key={div.id}>
                                            <section
                                                id={`divisi-${div.id}`}
                                                className="scroll-mt-24 overflow-hidden rounded-3xl border border-[#CFD8E2] bg-[#F7F8FA] shadow-soft"
                                            >
                                                {/* Division Header Strip */}
                                                <div className="flex flex-col justify-between gap-3 border-b border-[#DCE3EA] bg-[#26354B] px-6 py-5 text-[#F7F8FA] sm:flex-row sm:items-center sm:px-8">
                                                    <div>
                                                        <span className="inline-block rounded-full border border-[#B5A58A]/45 bg-[#B5A58A]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B5A58A]">
                                                            Seksi Bidang {index + 1}
                                                        </span>
                                                        <h3 className="mt-1.5 text-lg font-extrabold text-[#F7F8FA] sm:text-xl">
                                                            {div.name.replace(/^Sekbid\s+\d+\s*[—-]\s*/i, '')}
                                                        </h3>
                                                        {div.description && (
                                                            <p className="mt-0.5 text-xs text-[#DCE3EA]/75">{div.description}</p>
                                                        )}
                                                    </div>
                                                    <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#F7F8FA] sm:self-center">
                                                        <Users className="h-3.5 w-3.5 text-[#B5A58A]" />
                                                        {div.officers.length} Pengurus
                                                    </span>
                                                </div>

                                                {/* Top-Down Body: Ketua Sekbid Centered -> Connector -> Anggota Grid */}
                                                <div className="p-6 sm:p-8">
                                                    <div className="flex flex-col items-center">
                                                        <div className="w-full max-w-[235px]">
                                                            <OfficerPortraitCard
                                                                officer={head}
                                                                tier="head"
                                                                onSelect={(o) =>
                                                                    setSelectedOfficer({
                                                                        officer: o,
                                                                        divisionName: div.name,
                                                                    })
                                                                }
                                                            />
                                                        </div>

                                                        {members.length > 0 && (
                                                            <>
                                                                <div className="h-7 w-0.5 bg-[#8FA4B8]" />
                                                                <div className="mb-5 hidden h-0.5 w-2/3 bg-[#CFD8E2] sm:block" />
                                                            </>
                                                        )}
                                                    </div>

                                                    {members.length > 0 && (
                                                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                                                            {members.map((m) => (
                                                                <OfficerPortraitCard
                                                                    key={m.id}
                                                                    officer={m}
                                                                    tier="member"
                                                                    onSelect={(o) =>
                                                                        setSelectedOfficer({
                                                                            officer: o,
                                                                            divisionName: div.name,
                                                                        })
                                                                    }
                                                                />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </section>
                                        </Reveal>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Officer Portrait Detail Modal */}
            {selectedOfficer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="fixed inset-0 bg-[#26354B]/60 backdrop-blur-sm"
                        onClick={() => setSelectedOfficer(null)}
                    />
                    <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#CFD8E2] bg-[#F7F8FA] shadow-2xl">
                        <button
                            type="button"
                            onClick={() => setSelectedOfficer(null)}
                            aria-label="Tutup profil pengurus"
                            className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-[#26354B]/80 text-[#F7F8FA] transition hover:bg-[#26354B]"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        <div className="aspect-[4/4] w-full bg-[#26354B]">
                            {storageUrl(selectedOfficer.officer.photo) ? (
                                <img
                                    src={storageUrl(selectedOfficer.officer.photo)!}
                                    alt={selectedOfficer.officer.full_name}
                                    className="h-full w-full object-cover object-top"
                                />
                            ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#34465B] to-[#26354B]">
                                    <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#B5A58A]/60 bg-[#26354B] text-3xl font-extrabold text-[#F7F8FA]">
                                        {getInitials(selectedOfficer.officer.full_name)}
                                    </div>
                                    <p className="mt-3 text-xs text-[#DCE3EA]/75">Foto pengurus belum diunggah</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#607D9B]">
                                {selectedOfficer.officer.position_title}
                            </p>
                            <h3 className="mt-1 text-xl font-extrabold text-[#26354B]">
                                {selectedOfficer.officer.full_name}
                            </h3>
                            <p className="mt-1 text-xs font-medium text-[#718096]">
                                {selectedOfficer.divisionName}
                                {selectedOfficer.officer.class_name ? ` • Kelas ${selectedOfficer.officer.class_name}` : ''}
                            </p>
                            {selectedOfficer.officer.hobby && (
                                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#DCE3EA] px-3 py-1 text-xs font-semibold text-[#26354B]">
                                    Hobi: {selectedOfficer.officer.hobby}
                                </p>
                            )}
                            {selectedOfficer.officer.responsibilities ? (
                                <div className="mt-4 border-t border-[#DCE3EA] pt-4">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#607D9B]">
                                        Visi, Moto &amp; Peran di OSIS
                                    </p>
                                    <blockquote className="mt-2 whitespace-pre-line rounded-xl border-l-4 border-[#B5A58A] bg-[#DCE3EA]/50 px-4 py-3 text-sm leading-relaxed text-[#26354B]">
                                        {selectedOfficer.officer.responsibilities}
                                    </blockquote>
                                </div>
                            ) : (
                                <p className="mt-4 border-t border-[#DCE3EA] pt-4 text-xs italic text-[#718096]">
                                    Pengurus ini belum menambahkan visi atau moto pribadi.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </PublicLayout>
    );
}
