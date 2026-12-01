import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Menu,
    X,
    ShieldCheck,
    ChevronDown,
    Trophy,
    Newspaper,
    AlertCircle,
    Grid3X3,
    Clock,
    CalendarRange,
    FileText,
    Megaphone,
    ArrowUpRight,
    MessageSquarePlus,
    ShieldAlert,
    Sun,
    Moon,
    Search,
    Vote,
    Sparkles,
} from 'lucide-react';
import { SharedPageProps } from '@/types';
import { cn } from '@/lib/utils';
import { usePublicTheme } from '@/lib/theme';

interface SubMenuItem {
    label: string;
    desc: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
}

const INFO_MENU: SubMenuItem[] = [
    { label: 'Kalender Agenda OSIS', desc: 'Jadwal kegiatan, proker & lomba dalam 1 kalender', href: '/kalender', icon: CalendarRange },
    { label: 'Ekstrakurikuler & Prestasi', desc: 'Daftar ekskul SMKN 1 Air Putih & papan prestasi siswa', href: '/ekstrakurikuler', icon: Sparkles },
    { label: 'Polling Siswa', desc: 'Suarakan pilihanmu untuk kegiatan & lomba OSIS', href: '/polling', icon: Vote },
    { label: 'Berita & Liputan', desc: 'Kabar kegiatan dan prestasi siswa SMKN 1 Air Putih', href: '/berita', icon: Newspaper },
    { label: 'Pengumuman Resmi', desc: 'Edaran & informasi penting dari pengurus OSIS', href: '/pengumuman', icon: Megaphone },
    { label: 'Dokumen & AD/ART', desc: 'Berkas dan panduan resmi yang dapat diunduh', href: '/dokumen', icon: FileText },
    { label: 'Pengaduan Bullying (BK)', desc: 'Kanal rahasia perlindungan siswa ke Guru BK & Pembina', href: '/pengaduan-bullying', icon: ShieldAlert },
];

const LOMBA_MENU: SubMenuItem[] = [
    { label: 'Cabang Lomba', desc: 'Syarat, kuota & jadwal perlombaan siswa', href: '/lomba', icon: Trophy },
    { label: 'Status Kelas & Peserta', desc: 'Transparansi rekap peserta per kelas', href: '/peserta', icon: Grid3X3 },
    { label: 'Periode Pendaftaran', desc: 'Jadwal buka & tutup pendaftaran lomba', href: '/periode-pendaftaran', icon: Clock },
    { label: 'Agenda Kegiatan', desc: 'Class Meeting, PORSENI & agenda OSIS', href: '/kegiatan', icon: CalendarRange },
    { label: 'Lapor Kesalahan Data', desc: 'Ajukan perbaikan nama/kelas tanpa login', href: '/lapor-kesalahan', icon: AlertCircle },
];

export default function PublicLayout({ children }: { children: React.ReactNode }) {
    const { url, props } = usePage<SharedPageProps>();
    const { theme, toggleTheme } = usePublicTheme();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<'info' | 'lomba' | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchResults, setSearchResults] = useState<
        Array<{ type: string; title: string; subtitle: string; href: string }>
    >([]);
    const navRef = useRef<HTMLElement>(null);
    const tapCountRef = useRef(0);
    const tapTimerRef = useRef<number | null>(null);

    useEffect(() => {
        setOpenDropdown(null);
        setMobileOpen(false);
        setSearchOpen(false);
    }, [url]);

    useEffect(() => {
        const q = searchQuery.trim();
        if (!searchOpen || q.length < 2) {
            setSearchResults([]);
            setSearchLoading(false);
            return;
        }
        const controller = new AbortController();
        setSearchLoading(true);
        const timer = window.setTimeout(() => {
            fetch(`/cari?q=${encodeURIComponent(q)}`, { signal: controller.signal })
                .then((res) => res.json())
                .then((data) => {
                    setSearchResults(data.results || []);
                    setSearchLoading(false);
                })
                .catch(() => setSearchLoading(false));
        }, 220);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [searchQuery, searchOpen]);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (navRef.current && !navRef.current.contains(e.target as Node)) {
                setOpenDropdown(null);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpenDropdown(null);
                setMobileOpen(false);
                setSearchOpen(false);
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
                e.preventDefault();
                const prefix = props.auth?.admin?.portal_prefix || 'admin';
                router.visit(props.auth?.admin ? `/${prefix}/dashboard` : '/login');
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [props.auth?.admin]);

    const handleSecretFooterTap = () => {
        tapCountRef.current += 1;
        if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
        if (tapCountRef.current >= 5) {
            tapCountRef.current = 0;
            const prefix = props.auth?.admin?.portal_prefix || 'admin';
            router.visit(props.auth?.admin ? `/${prefix}/dashboard` : '/login');
            return;
        }
        tapTimerRef.current = window.setTimeout(() => {
            tapCountRef.current = 0;
        }, 1800);
    };

    const isGroupActive = (items: SubMenuItem[]) => items.some((i) => url.startsWith(i.href));

    interface MegaPromo {
        eyebrow: string;
        headline: string;
        subtitle: string;
        ctaLabel: string;
        ctaHref: string;
    }

    const MEGA_PROMOS: Record<'info' | 'lomba', MegaPromo> = {
        info: {
            eyebrow: 'OSIS SMKN 1 Air Putih • 2026/2027',
            headline: 'Publikasi & Layanan Siswa',
            subtitle: 'Jelajahi berita, kalender agenda, ekstrakurikuler, polling siswa, dokumen resmi, hingga kanal rahasia BK.',
            ctaLabel: 'Lihat Semua Berita',
            ctaHref: '/berita',
        },
        lomba: {
            eyebrow: 'Ajang Prestasi Antar Kelas',
            headline: 'Portal Lomba & Kegiatan',
            subtitle: 'Pantau seluruh cabang lomba aktif, daftar online mandiri, cek status kelas, dan laporkan kesalahan data.',
            ctaLabel: 'Semua Cabang Lomba',
            ctaHref: '/lomba',
        },
    };

    const MegaMenuPanel = ({
        kind,
        items,
    }: {
        kind: 'info' | 'lomba';
        items: SubMenuItem[];
    }) => {
        const promo = MEGA_PROMOS[kind];
        return (
            <div className="absolute inset-x-4 top-full z-50 mx-auto mt-2 max-w-5xl overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] shadow-2xl">
                <div className="grid grid-cols-1 md:grid-cols-12">
                    {/* Left Featured Spotlight Card (matching reference layout) */}
                    <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0B1020] via-[#131A2C] to-[#1A2236] p-7 text-white md:col-span-4">
                        <div className="relative">
                            <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                                {promo.eyebrow}
                            </span>
                            <h3 className="font-display mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white">
                                {promo.headline}
                            </h3>
                            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                                {promo.subtitle}
                            </p>
                        </div>

                        <div className="relative mt-6">
                            <Link
                                href={promo.ctaHref}
                                onClick={() => setOpenDropdown(null)}
                                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#F4C430] px-5 text-xs font-extrabold text-[#0B0D0E] shadow-md transition hover:bg-[#e5b520]"
                            >
                                {promo.ctaLabel}
                                <ArrowUpRight className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>

                    {/* Right Spacious Multi-Column Grid */}
                    <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-2 md:col-span-8 md:p-6">
                        {items.map((item) => {
                            const Icon = item.icon;
                            const active = url.startsWith(item.href);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setOpenDropdown(null)}
                                    className={cn(
                                        'group flex items-start gap-3.5 rounded-xl border p-3.5 transition-all',
                                        active
                                            ? 'border-[#F4C430]/50 bg-[var(--ed-surface-alt)]'
                                            : 'border-transparent hover:border-[var(--ed-border)] hover:bg-[var(--ed-surface-alt)]'
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors',
                                            active
                                                ? 'border-[#F4C430]/40 bg-[#F4C430]/15 text-[var(--ed-accent)]'
                                                : 'border-[var(--ed-border)] bg-[var(--ed-bg)] text-[var(--ed-steel)] group-hover:border-[#F4C430]/40 group-hover:text-[var(--ed-accent)]'
                                        )}
                                    >
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-bold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                                {item.label}
                                            </p>
                                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--ed-accent)] opacity-0 transition group-hover:opacity-100" />
                                        </div>
                                        <p className="mt-0.5 text-xs leading-snug text-[var(--ed-muted)]">
                                            {item.desc}
                                        </p>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    };

    const navLinkClass = (active: boolean) =>
        cn(
            'relative py-2 font-mono text-[11px] font-medium uppercase tracking-[0.11em] transition-colors',
            active ? 'text-[var(--ed-accent)]' : 'text-[var(--ed-text-2)] hover:text-[var(--ed-text)]'
        );

    return (
        <div
            className={cn(
                'flex min-h-screen flex-col bg-[var(--ed-bg)] text-[var(--ed-text)] transition-colors duration-200',
                theme === 'dark' ? 'dark-editorial' : 'public-light'
            )}
        >
            {/* SWISS EDITORIAL NAVBAR — LIGHT & DARK MODE */}
            <header
                ref={navRef}
                className="sticky top-0 z-40 border-b border-[var(--ed-border)] bg-[var(--ed-surface)]"
            >
                <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                    {/* Identitas Resmi Sekolah & OSIS */}
                    <Link href="/" className="group flex shrink-0 items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] p-1 transition-colors group-hover:border-[#F4C430]">
                            <img
                                src="/images/logo-osis.png"
                                alt="Logo OSIS SMK Negeri 1 Air Putih"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div className="leading-none">
                            <span className="font-display block text-[15px] font-bold tracking-tight text-[var(--ed-text)]">
                                OSIS SMKN 1 <span className="text-[var(--ed-accent)]">Air Putih</span>
                            </span>
                            <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.18em] text-[var(--ed-muted)]">
                                MASA BAKTI 2026 / 2027
                            </span>
                        </div>
                    </Link>

                    {/* Navigasi Utama */}
                    <nav className="hidden items-center gap-5 lg:flex">
                        <Link href="/" className={navLinkClass(url === '/')}>
                            Beranda
                            {url === '/' && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />}
                        </Link>
                        <Link href="/profil" className={navLinkClass(url.startsWith('/profil'))}>
                            Profil
                            {url.startsWith('/profil') && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />}
                        </Link>
                        <Link href="/struktur" className={navLinkClass(url.startsWith('/struktur'))}>
                            Pengurus
                            {url.startsWith('/struktur') && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />}
                        </Link>
                        <Link href="/program-kerja" className={navLinkClass(url.startsWith('/program-kerja'))}>
                            Program
                            {url.startsWith('/program-kerja') && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />}
                        </Link>

                        <div className="relative">
                            <button
                                type="button"
                                aria-expanded={openDropdown === 'info'}
                                aria-haspopup="menu"
                                onClick={() => setOpenDropdown(openDropdown === 'info' ? null : 'info')}
                                className={cn(
                                    'inline-flex items-center gap-1',
                                    navLinkClass(isGroupActive(INFO_MENU) || openDropdown === 'info')
                                )}
                            >
                                Publikasi
                                <ChevronDown className={cn('h-3 w-3 transition', openDropdown === 'info' && 'rotate-180')} />
                                {isGroupActive(INFO_MENU) && (
                                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />
                                )}
                            </button>
                        </div>

                        <Link href="/dokumentasi" className={navLinkClass(url.startsWith('/dokumentasi'))}>
                            Galeri
                            {url.startsWith('/dokumentasi') && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />}
                        </Link>

                        <div className="relative">
                            <button
                                type="button"
                                aria-expanded={openDropdown === 'lomba'}
                                aria-haspopup="menu"
                                onClick={() => setOpenDropdown(openDropdown === 'lomba' ? null : 'lomba')}
                                className={cn(
                                    'inline-flex items-center gap-1',
                                    navLinkClass(isGroupActive(LOMBA_MENU) || openDropdown === 'lomba')
                                )}
                            >
                                Lomba
                                <ChevronDown className={cn('h-3 w-3 transition', openDropdown === 'lomba' && 'rotate-180')} />
                                {isGroupActive(LOMBA_MENU) && (
                                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#F4C430]" />
                                )}
                            </button>
                        </div>

                        {/* Search + Theme Switcher + CTA Aspirasi */}
                        <div className="ml-1 flex items-center gap-2 border-l border-[var(--ed-border)] pl-3.5">
                            <button
                                type="button"
                                onClick={() => setSearchOpen(true)}
                                title="Cari cepat (Ctrl + K)"
                                aria-label="Buka pencarian cepat"
                                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-2.5 text-xs text-[var(--ed-muted)] transition hover:border-[#F4C430] hover:text-[var(--ed-text)]"
                            >
                                <Search className="h-3.5 w-3.5" />
                                <span className="hidden font-mono text-[10px] xl:inline">Ctrl+K</span>
                            </button>

                            <button
                                type="button"
                                onClick={toggleTheme}
                                title={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                                aria-label={theme === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] text-[var(--ed-text)] transition hover:border-[#F4C430] hover:text-[var(--ed-accent)]"
                            >
                                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                            </button>

                            <Link
                                href="/aspirasi"
                                className={cn(
                                    'inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition',
                                    url.startsWith('/aspirasi')
                                        ? 'bg-[var(--ed-text)] text-[var(--ed-bg)]'
                                        : 'bg-[#F4C430] text-[#0B0D0E] hover:bg-[#E5B520]'
                                )}
                            >
                                <MessageSquarePlus className="h-3.5 w-3.5" />
                                Aspirasi
                            </Link>

                            {props.auth?.admin && (
                                <Link
                                    href={`/${props.auth.admin.portal_prefix || 'admin'}/dashboard`}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-3 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--ed-text)] transition hover:border-[#F4C430] hover:text-[var(--ed-accent)]"
                                >
                                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--ed-accent)]" />
                                    Dashboard
                                </Link>
                            )}
                        </div>
                    </nav>

                    {/* Mobile Search + Theme Toggle + Hamburger */}
                    <div className="flex items-center gap-2 lg:hidden">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Cari cepat"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] text-[var(--ed-text)]"
                        >
                            <Search className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] text-[var(--ed-text)]"
                        >
                            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] text-[var(--ed-text)] transition hover:border-[#F4C430]"
                            aria-label="Toggle menu"
                        >
                            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {/* Desktop Wide Mega-Menu Layer (Publikasi & Lomba) */}
                <div className="hidden lg:block">
                    {openDropdown === 'info' && <MegaMenuPanel kind="info" items={INFO_MENU} />}
                    {openDropdown === 'lomba' && <MegaMenuPanel kind="lomba" items={LOMBA_MENU} />}
                </div>

                {/* Mobile Drawer */}
                {mobileOpen && (
                    <div className="overflow-hidden border-t border-[var(--ed-border)] bg-[var(--ed-surface)] lg:hidden">
                            <div className="max-h-[82vh] space-y-5 overflow-y-auto px-5 py-6">
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { label: 'Beranda', href: '/' },
                                        { label: 'Profil OSIS', href: '/profil' },
                                        { label: 'Pengurus', href: '/struktur' },
                                        { label: 'Program Kerja', href: '/program-kerja' },
                                        { label: 'Galeri Foto', href: '/dokumentasi' },
                                        { label: 'Kontak OSIS', href: '/kontak' },
                                    ].map((item) => (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className="rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-3.5 py-2.5 font-mono text-xs uppercase tracking-wider text-[var(--ed-text)]"
                                        >
                                            {item.label}
                                        </Link>
                                    ))}
                                </div>

                                <div className="border-t border-[var(--ed-border)] pt-4">
                                    <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ed-accent)]">
                                        // Publikasi &amp; Arsip
                                    </p>
                                    <div className="space-y-1">
                                        {INFO_MENU.map((i) => (
                                            <Link
                                                key={i.href}
                                                href={i.href}
                                                className="block rounded-[6px] px-2 py-2 text-sm text-[var(--ed-text-2)] hover:bg-[var(--ed-surface-alt)] hover:text-[var(--ed-text)]"
                                            >
                                                {i.label}
                                            </Link>
                                        ))}
                                    </div>
                                </div>

                                <div className="border-t border-[var(--ed-border)] pt-4">
                                    <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--ed-steel)]">
                                        // Portal Perlombaan OSIS
                                    </p>
                                    <div className="space-y-1">
                                        {LOMBA_MENU.map((i) => (
                                            <Link
                                                key={i.href}
                                                href={i.href}
                                                className="block rounded-[6px] px-2 py-2 text-sm text-[var(--ed-text-2)] hover:bg-[var(--ed-surface-alt)] hover:text-[var(--ed-text)]"
                                            >
                                                {i.label}
                                            </Link>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2 border-t border-[var(--ed-border)] pt-4">
                                    <Link
                                        href="/aspirasi"
                                        className="flex h-11 items-center justify-center gap-2 rounded-[6px] bg-[#F4C430] font-mono text-xs font-bold uppercase tracking-wider text-[#0B0D0E]"
                                    >
                                        <MessageSquarePlus className="h-4 w-4" /> Kirim Aspirasi Siswa
                                    </Link>
                                    {props.auth?.admin && (
                                        <Link
                                            href={`/${props.auth.admin.portal_prefix || 'admin'}/dashboard`}
                                            className="flex h-10 items-center justify-center gap-2 rounded-[6px] border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] font-mono text-xs uppercase tracking-wider text-[var(--ed-text)]"
                                        >
                                            <ShieldCheck className="h-4 w-4 text-[var(--ed-accent)]" /> Dashboard Pengurus
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
            </header>

            <main className="flex-1">{children}</main>

            {/* FOOTER RESMI OSIS SMK NEGERI 1 AIR PUTIH (Visual Anchor Gelap di Kedua Mode) */}
            <footer className="border-t border-[#2A3036] bg-[#14181D] text-[#A1A8AE]">
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 gap-12 border-b border-[#2A3036] pb-12 lg:grid-cols-12">
                        <div className="lg:col-span-5">
                            <div className="flex items-center gap-3.5">
                                <div className="flex h-11 w-11 items-center justify-center rounded-[6px] border border-[#F4C430]/40 bg-[#1D232A] p-1.5">
                                    <img
                                        src="/images/logo-osis.png"
                                        alt="Logo OSIS SMK Negeri 1 Air Putih"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                                <div>
                                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#F4C430]">
                                        ORGANISASI SISWA INTRA SEKOLAH
                                    </p>
                                    <p className="font-display text-lg font-bold text-[#F3F4F1]">
                                        SMK Negeri 1 Air Putih
                                    </p>
                                </div>
                            </div>
                            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#A1A8AE]">
                                Portal digital resmi OSIS SMK Negeri 1 Air Putih masa bakti 2026/2027 — pusat informasi
                                kegiatan, transparansi program kerja 6 seksi bidang, dokumentasi sekolah, dan kanal
                                aspirasi seluruh siswa.
                            </p>
                            <p className="mt-4 font-mono text-[11px] text-[#707880]">
                                Jl. Lintas Sumatera, Kec. Air Putih, Kab. Batu Bara, Sumatera Utara
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
                            <div>
                                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4C430]">
                                    01 / Organisasi
                                </p>
                                <ul className="mt-4 space-y-2.5 text-sm">
                                    <li><Link href="/profil" className="transition hover:text-[#F4C430]">Profil &amp; Sejarah</Link></li>
                                    <li><Link href="/struktur" className="transition hover:text-[#F4C430]">Struktur 51 Pengurus</Link></li>
                                    <li><Link href="/program-kerja" className="transition hover:text-[#F4C430]">Program Kerja</Link></li>
                                    <li><Link href="/kontak" className="transition hover:text-[#F4C430]">Kontak Sekolah</Link></li>
                                </ul>
                            </div>

                            <div>
                                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4C430]">
                                    02 / Publikasi
                                </p>
                                <ul className="mt-4 space-y-2.5 text-sm">
                                    <li><Link href="/berita" className="transition hover:text-[#F4C430]">Berita &amp; Liputan</Link></li>
                                    <li><Link href="/pengumuman" className="transition hover:text-[#F4C430]">Pengumuman Resmi</Link></li>
                                    <li><Link href="/dokumentasi" className="transition hover:text-[#F4C430]">Galeri Kegiatan</Link></li>
                                    <li><Link href="/aspirasi" className="transition hover:text-[#F4C430]">Aspirasi Siswa</Link></li>
                                    <li><Link href="/pengaduan-bullying" className="transition hover:text-[#F4C430]">Pengaduan Bullying (BK)</Link></li>
                                </ul>
                            </div>

                            <div className="col-span-2 sm:col-span-1">
                                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F4C430]">
                                    03 / Portal Lomba
                                </p>
                                <ul className="mt-4 space-y-2.5 text-sm">
                                    <li><Link href="/lomba" className="transition hover:text-[#F4C430]">Cabang Lomba</Link></li>
                                    <li><Link href="/peserta" className="transition hover:text-[#F4C430]">Status Kelas</Link></li>
                                    <li><Link href="/dokumen" className="transition hover:text-[#F4C430]">Dokumen &amp; AD/ART</Link></li>
                                    <li><Link href="/lapor-kesalahan" className="transition hover:text-[#F4C430]">Lapor Kesalahan</Link></li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <div className="mt-8 flex flex-col justify-between gap-3 font-mono text-[11px] text-[#707880] sm:flex-row">
                        <p>&copy; {new Date().getFullYear()} OSIS SMK Negeri 1 Air Putih. Seluruh hak cipta dilindungi.</p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Link href="/aspirasi" className="transition hover:text-[#F3F4F1]">
                                Kebijakan Privasi Aspirasi
                            </Link>
                            <span onClick={handleSecretFooterTap} className="select-none">
                                KABINET 2026/2027 • SMKN 1 AIR PUTIH
                            </span>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Global Search Modal (Ctrl + K) */}
            {searchOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-4 pt-20"
                    onClick={() => setSearchOpen(false)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] shadow-2xl"
                    >
                            <div className="flex items-center gap-3 border-b border-[var(--ed-border)] px-4 py-3">
                                <Search className="h-4 w-4 shrink-0 text-[var(--ed-accent)]" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari berita, lomba, pengumuman, ekskul, dokumen, atau nama pengurus..."
                                    autoFocus
                                    className="w-full bg-transparent text-sm text-[var(--ed-text)] placeholder:text-[var(--ed-muted)] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => setSearchOpen(false)}
                                    className="rounded-md border border-[var(--ed-border)] px-2 py-0.5 font-mono text-[10px] text-[var(--ed-muted)] hover:text-[var(--ed-text)]"
                                >
                                    ESC
                                </button>
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto p-2">
                                {searchQuery.trim().length < 2 ? (
                                    <div className="p-4">
                                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--ed-muted)]">
                                            Akses Cepat
                                        </p>
                                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                                            {[
                                                { label: 'Kalender Agenda OSIS', href: '/kalender' },
                                                { label: 'Ekstrakurikuler & Prestasi', href: '/ekstrakurikuler' },
                                                { label: 'Polling Siswa', href: '/polling' },
                                                { label: 'Cabang Lomba & Daftar', href: '/lomba' },
                                                { label: 'Cek Status Peserta', href: '/peserta' },
                                                { label: 'Pengaduan Bullying (BK)', href: '/pengaduan-bullying' },
                                            ].map((qLink) => (
                                                <Link
                                                    key={qLink.href}
                                                    href={qLink.href}
                                                    onClick={() => setSearchOpen(false)}
                                                    className="flex items-center justify-between rounded-lg border border-[var(--ed-border)] bg-[var(--ed-bg)] px-3 py-2 text-xs font-semibold text-[var(--ed-text)] transition hover:border-[#F4C430]"
                                                >
                                                    <span>{qLink.label}</span>
                                                    <ArrowUpRight className="h-3.5 w-3.5 text-[var(--ed-muted)]" />
                                                </Link>
                                            ))}
                                        </div>
                                    </div>
                                ) : searchLoading ? (
                                    <p className="py-8 text-center text-xs text-[var(--ed-muted)]">Mencari di seluruh web OSIS...</p>
                                ) : searchResults.length === 0 ? (
                                    <p className="py-8 text-center text-xs text-[var(--ed-muted)]">
                                        Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-[var(--ed-border)]">
                                        {searchResults.map((res, idx) => (
                                            <Link
                                                key={`${res.href}-${idx}`}
                                                href={res.href}
                                                onClick={() => setSearchOpen(false)}
                                                className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition hover:bg-[var(--ed-surface-alt)]"
                                            >
                                                <div className="min-w-0">
                                                    <span className="inline-block rounded bg-[#F4C430]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--ed-accent)]">
                                                        {res.type}
                                                    </span>
                                                    <p className="mt-1 truncate text-sm font-semibold text-[var(--ed-text)]">
                                                        {res.title}
                                                    </p>
                                                    <p className="truncate text-xs text-[var(--ed-muted)]">{res.subtitle}</p>
                                                </div>
                                                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--ed-muted)]" />
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
        </div>
    );
}
