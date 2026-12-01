import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    CalendarRange,
    Trophy,
    Clock,
    Users,
    Megaphone,
    AlertTriangle,
    BarChart3,
    History,
    Archive,
    Settings,
    LogOut,
    Menu,
    X,
    ExternalLink,
    ChevronRight,
    Grid3X3,
    Building2,
    Network,
    Briefcase,
    Newspaper,
    Image as ImageIcon,
    FileText,
    UserCog,
    Search,
    Bell,
    Mail,
    ClipboardList,
    MessageSquareText,
    ShieldAlert,
    Wallet,
    Vote,
    Sparkles,
} from 'lucide-react';
import { SharedPageProps } from '@/types';
import { cn } from '@/lib/utils';
import { hasPermission } from '@/lib/permissions';

interface NavItem {
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    permission?: string;
    badgeKey?: 'pending_articles' | 'pending_programs' | 'pending_galleries' | 'open_reports' | 'new_aspirations' | 'new_bullying';
}

const PORTAL_TITLES: Record<string, string> = {
    admin: 'Portal Super Admin',
    ketua: 'Portal Ketua & Wakil OSIS',
    sekretaris: 'Portal Kesekretariatan',
    bendahara: 'Portal Bendahara OSIS',
    sekbid: 'Portal Seksi Bidang',
    bk: 'Portal Guru BK (Rahasia)',
    pembina: 'Portal Pembina OSIS',
};

const BK_SIDEBAR_GROUPS: Array<{ title: string; items: NavItem[] }> = [
    {
        title: 'Ruang Bimbingan Konseling',
        items: [
            { label: 'Dashboard Guru BK', path: '/dashboard', icon: LayoutDashboard },
            { label: 'Pengaduan Bullying', path: '/pengaduan-bullying', icon: ShieldAlert, permission: 'bullying.view', badgeKey: 'new_bullying' },
            { label: 'Pengaturan Akun', path: '/pengaturan', icon: Settings },
        ],
    },
];

const SEKBID_SIDEBAR_GROUPS: Array<{ title: string; items: NavItem[] }> = [
    {
        title: 'Ruang Seksi Bidang',
        items: [
            { label: 'Dashboard Sekbid', path: '/dashboard', icon: LayoutDashboard },
            { label: 'Program Kerja Sekbid', path: '/program-kerja', icon: Briefcase },
            { label: 'Draf Berita & Liputan', path: '/berita', icon: Newspaper, permission: 'articles.view' },
            { label: 'Bukti Dokumentasi', path: '/dokumentasi', icon: ImageIcon },
            { label: 'Transparansi Kas OSIS', path: '/keuangan', icon: Wallet, permission: 'finance.view' },
            { label: 'Profil, Hobi & Foto', path: '/pengaturan', icon: Settings },
        ],
    },
];

const SIDEBAR_GROUPS: Array<{ title: string; items: NavItem[] }> = [
    {
        title: 'OVERVIEW',
        items: [
            { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        ],
    },
    {
        title: 'PERLINDUNGAN SISWA (RAHASIA)',
        items: [
            { label: 'Pengaduan Bullying', path: '/pengaduan-bullying', icon: ShieldAlert, permission: 'bullying.view', badgeKey: 'new_bullying' },
        ],
    },
    {
        title: 'KEUANGAN',
        items: [
            { label: 'Keuangan & Kas OSIS', path: '/keuangan', icon: Wallet, permission: 'finance.view' },
        ],
    },
    {
        title: 'ORGANISASI',
        items: [
            { label: 'Profil & AD/ART', path: '/profil-osis', icon: Building2, permission: 'organization.view' },
            { label: 'Struktur Organisasi', path: '/struktur-pengurus', icon: Network, permission: 'organization.view' },
            { label: 'Akun & Role', path: '/akun', icon: UserCog, permission: 'accounts.view' },
        ],
    },
    {
        title: 'KEGIATAN',
        items: [
            { label: 'Program Kerja', path: '/program-kerja', icon: Briefcase, permission: 'programs.view', badgeKey: 'pending_programs' },
            { label: 'Kegiatan OSIS', path: '/kegiatan', icon: CalendarRange, permission: 'secretariat.view' },
            { label: 'Cabang Lomba', path: '/lomba', icon: Trophy, permission: 'secretariat.view' },
            { label: 'Periode Pendaftaran', path: '/periode', icon: Clock, permission: 'secretariat.view' },
            { label: 'Ekstrakurikuler', path: '/ekstrakurikuler', icon: Sparkles, permission: 'secretariat.view' },
            { label: 'Polling Siswa', path: '/polling', icon: Vote, permission: 'secretariat.view' },
        ],
    },
    {
        title: 'PUBLIKASI',
        items: [
            { label: 'Berita & Artikel', path: '/berita', icon: Newspaper, permission: 'articles.view', badgeKey: 'pending_articles' },
            { label: 'Pengumuman', path: '/pengumuman', icon: Megaphone, permission: 'secretariat.view' },
            { label: 'Galeri Dokumentasi', path: '/dokumentasi', icon: ImageIcon, permission: 'galleries.view', badgeKey: 'pending_galleries' },
        ],
    },
    {
        title: 'DOKUMEN',
        items: [
            { label: 'Dokumen Organisasi', path: '/dokumen', icon: FileText, permission: 'documents.view' },
            { label: 'Arsip Kegiatan', path: '/arsip', icon: Archive, permission: 'secretariat.view' },
        ],
    },
    {
        title: 'KESEKRETARIATAN',
        items: [
            { label: 'Monitoring Per Kelas', path: '/per-kelas', icon: Grid3X3, permission: 'secretariat.view' },
            { label: 'Data Peserta', path: '/peserta', icon: Users, permission: 'secretariat.view' },
            { label: 'Surat Masuk & Keluar', path: '/surat', icon: Mail, permission: 'secretariat.view' },
            { label: 'Notulen Rapat', path: '/notulen', icon: ClipboardList, permission: 'secretariat.view' },
            { label: 'Aspirasi Siswa', path: '/aspirasi', icon: MessageSquareText, permission: 'secretariat.view', badgeKey: 'new_aspirations' },
            { label: 'Laporan Kesalahan', path: '/laporan-kesalahan', icon: AlertTriangle, permission: 'secretariat.view', badgeKey: 'open_reports' },
            { label: 'Statistik & Ekspor', path: '/statistik', icon: BarChart3, permission: 'secretariat.view' },
            { label: 'Activity Log', path: '/activity-log', icon: History, permission: 'activity_logs.view' },
        ],
    },
    {
        title: 'SYSTEM',
        items: [
            { label: 'Pengaturan & Profil Saya', path: '/pengaturan', icon: Settings },
        ],
    },
];

export default function AdminLayout({
    title,
    breadcrumb,
    actions,
    children,
}: {
    title: string;
    breadcrumb?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
}) {
    const { url, props } = usePage<SharedPageProps>();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [quickQuery, setQuickQuery] = useState('');
    const [searchFocused, setSearchFocused] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);
    const notifRef = useRef<HTMLDivElement>(null);
    const admin = props.auth?.admin;

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
                setSearchFocused(false);
            }
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setSearchFocused(false);
                setNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const portalPrefix = admin?.portal_prefix || 'admin';
    const portalBase = `/${portalPrefix}`;
    const portalTitle = PORTAL_TITLES[portalPrefix] || 'Dashboard Pengurus';

    const handleLogout = () => {
        router.post(`${portalBase}/logout`);
    };

    const isBkRole = admin?.role === 'guru_bk';
    const isSekbidRole = admin?.role === 'ketua_bidang' || admin?.role === 'anggota_bidang';
    const isReadOnlyRole =
        admin?.role === 'ketua' ||
        admin?.role === 'wakil_ketua' ||
        admin?.role === 'pembina';

    const activeSidebarGroups = isBkRole
        ? BK_SIDEBAR_GROUPS
        : isSekbidRole
          ? SEKBID_SIDEBAR_GROUPS
          : SIDEBAR_GROUPS;

    const quickMatches = useMemo(() => {
        const q = quickQuery.trim().toLowerCase();
        if (!q) return [];
        return activeSidebarGroups
            .flatMap((g) => g.items)
            .filter((item) => !item.permission || hasPermission(admin, item.permission))
            .filter((item) => item.label.toLowerCase().includes(q))
            .slice(0, 6);
    }, [quickQuery, admin, activeSidebarGroups]);

    const notificationItems = useMemo(() => {
        const items: Array<{
            key: string;
            label: string;
            description: string;
            count: number;
            href: string;
            tone: 'rose' | 'amber' | 'sky' | 'slate';
            icon: React.ComponentType<{ className?: string }>;
        }> = [];

        const newBullying = props.badges?.new_bullying ?? 0;
        const newAspirations = props.badges?.new_aspirations ?? 0;
        const openReports = props.badges?.open_reports ?? 0;
        const pendingArticles = props.badges?.pending_articles ?? 0;
        const pendingPrograms = props.badges?.pending_programs ?? 0;
        const pendingGalleries = props.badges?.pending_galleries ?? 0;

        if (newBullying > 0 && hasPermission(admin, 'bullying.view')) {
            items.push({
                key: 'new_bullying',
                label: 'Laporan Perundungan (Bullying)',
                description: `${newBullying} laporan baru perlu segera ditinjau`,
                count: newBullying,
                href: `${portalBase}/pengaduan-bullying`,
                tone: 'rose',
                icon: ShieldAlert,
            });
        }
        if (!isBkRole && !isSekbidRole && newAspirations > 0 && hasPermission(admin, 'secretariat.view')) {
            items.push({
                key: 'new_aspirations',
                label: 'Aspirasi Siswa Baru',
                description: `${newAspirations} aspirasi masuk menunggu respon`,
                count: newAspirations,
                href: `${portalBase}/aspirasi`,
                tone: 'amber',
                icon: MessageSquareText,
            });
        }
        if (!isBkRole && !isSekbidRole && openReports > 0 && hasPermission(admin, 'secretariat.view')) {
            items.push({
                key: 'open_reports',
                label: 'Laporan Kesalahan Data',
                description: `${openReports} laporan peserta masih terbuka`,
                count: openReports,
                href: `${portalBase}/laporan-kesalahan`,
                tone: 'amber',
                icon: AlertTriangle,
            });
        }
        if (!isBkRole && !isSekbidRole && pendingArticles > 0 && hasPermission(admin, 'articles.publish')) {
            items.push({
                key: 'pending_articles',
                label: 'Berita Menunggu Review',
                description: `${pendingArticles} artikel siap dipublikasikan`,
                count: pendingArticles,
                href: `${portalBase}/berita`,
                tone: 'sky',
                icon: Newspaper,
            });
        }
        if (!isBkRole && !isSekbidRole && pendingPrograms > 0 && hasPermission(admin, 'programs.view')) {
            items.push({
                key: 'pending_programs',
                label: 'Program Kerja Menunggu ACC',
                description: `${pendingPrograms} proker sekbid belum dipublikasikan`,
                count: pendingPrograms,
                href: `${portalBase}/program-kerja`,
                tone: 'slate',
                icon: Briefcase,
            });
        }
        if (!isBkRole && !isSekbidRole && pendingGalleries > 0 && hasPermission(admin, 'galleries.view')) {
            items.push({
                key: 'pending_galleries',
                label: 'Dokumentasi Menunggu ACC',
                description: `${pendingGalleries} galeri sekbid belum dipublikasikan`,
                count: pendingGalleries,
                href: `${portalBase}/dokumentasi`,
                tone: 'slate',
                icon: ImageIcon,
            });
        }
        if (props.kasNotice?.status === 'unpaid' && hasPermission(admin, 'finance.view')) {
            items.push({
                key: 'kas_unpaid',
                label: `Iuran Kas ${props.kasNotice.month_label} Belum Lunas`,
                description: `Setor ke ${props.kasNotice.bendahara_name} • Cek transparansi kas`,
                count: 1,
                href: `${portalBase}/keuangan`,
                tone: 'amber',
                icon: Wallet,
            });
        }

        return items;
    }, [props.badges, props.kasNotice, admin, portalBase, isBkRole, isSekbidRole]);

    const totalNotifications = useMemo(
        () => notificationItems.reduce((sum, item) => sum + item.count, 0),
        [notificationItems]
    );

    const sidebarContent = (
        <div className="flex h-full flex-col bg-white text-slate-700">
            {/* Clean White Brand Header */}
            <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5">
                <Link href={`${portalBase}/dashboard`} className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1">
                        <img
                            src="/images/logo-osis.png"
                            alt="Logo OSIS SMK Negeri 1 Air Putih"
                            className="h-full w-full object-contain"
                        />
                    </div>
                    <div className="leading-tight">
                        <span className="font-display block text-sm font-bold tracking-tight text-slate-900">
                            OSIS SMKN 1 Air Putih
                        </span>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-600">
                            {portalTitle}
                        </span>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                {activeSidebarGroups.map((group) => {
                    const visibleItems = group.items.filter(
                        (item) => !item.permission || hasPermission(admin, item.permission)
                    );
                    if (visibleItems.length === 0) return null;

                    return (
                        <div key={group.title}>
                            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {group.title}
                            </p>
                            <div className="space-y-0.5">
                                {visibleItems.map((item) => {
                                    const Icon = item.icon;
                                    const fullHref = `${portalBase}${item.path}`;
                                    const active = url.startsWith(fullHref);
                                    return (
                                        <Link
                                            key={fullHref}
                                            href={fullHref}
                                            onClick={() => setSidebarOpen(false)}
                                            className={cn(
                                                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition',
                                                active
                                                    ? 'bg-slate-900 font-semibold text-white shadow-xs'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                            )}
                                        >
                                            <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-[#F4C430]' : 'text-slate-400')} />
                                            <span className="flex-1 truncate">{item.label}</span>
                                            {item.badgeKey && (props.badges?.[item.badgeKey] ?? 0) > 0 && (
                                                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                                                    {props.badges?.[item.badgeKey]}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Clean Light Account Footer */}
            <div className="border-t border-slate-200 bg-slate-50/80 p-3">
                <div className="mb-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                    <p className="truncate text-xs font-bold text-slate-900">{admin?.name}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="inline-flex truncate rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                            {admin?.role_label || admin?.role}
                        </span>
                        <Link
                            href="/"
                            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
                        >
                            Publik <ExternalLink className="h-3 w-3" />
                        </Link>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                </button>
            </div>
        </div>
    );

    return (
        <div className="admin-light flex min-h-screen bg-[#EEF2F6] text-slate-900">
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 lg:block">
                {sidebarContent}
            </aside>

            {sidebarOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <aside className="relative z-10 h-full w-64 border-r border-slate-200 bg-white shadow-2xl">
                        {sidebarContent}
                    </aside>
                </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(true)}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 lg:hidden"
                            aria-label="Buka navigasi"
                        >
                            <Menu className="h-4 w-4" />
                        </button>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs text-slate-400">
                                <span>Dashboard</span>
                                <ChevronRight className="h-3 w-3" />
                                <span className="truncate font-semibold text-slate-700">{breadcrumb || title}</span>
                            </div>
                            <h1 className="font-display truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                                {title}
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        {/* Quick Module Search */}
                        <div ref={searchRef} className="relative hidden md:block">
                            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={quickQuery}
                                onFocus={() => setSearchFocused(true)}
                                onChange={(e) => setQuickQuery(e.target.value)}
                                placeholder="Cari modul..."
                                className="h-9 w-48 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition focus:w-56 focus:border-slate-900 focus:bg-white focus:outline-none"
                            />
                            {searchFocused && quickMatches.length > 0 && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-elevated">
                                    {quickMatches.map((item) => {
                                        const Icon = item.icon;
                                        const fullHref = `${portalBase}${item.path}`;
                                        return (
                                            <Link
                                                key={fullHref}
                                                href={fullHref}
                                                onClick={() => {
                                                    setQuickQuery('');
                                                    setSearchFocused(false);
                                                }}
                                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                                            >
                                                <Icon className="h-3.5 w-3.5 text-slate-500" />
                                                <span>{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div ref={notifRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setNotifOpen((prev) => !prev)}
                                title={
                                    totalNotifications > 0
                                        ? `${totalNotifications} notifikasi aktif`
                                        : 'Notifikasi'
                                }
                                aria-label="Buka notifikasi"
                                aria-expanded={notifOpen}
                                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                            >
                                <Bell className="h-4 w-4" />
                                {totalNotifications > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                                        {totalNotifications}
                                    </span>
                                )}
                            </button>

                            {notifOpen && (
                                <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-elevated">
                                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
                                        <span className="text-xs font-bold text-slate-900">Notifikasi</span>
                                        <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                            {totalNotifications} aktif
                                        </span>
                                    </div>

                                    {notificationItems.length === 0 ? (
                                        <div className="px-4 py-6 text-center">
                                            <p className="text-xs font-medium text-slate-600">
                                                Tidak ada notifikasi baru saat ini.
                                            </p>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                Semua laporan & antrean sudah ditangani.
                                            </p>
                                            {hasPermission(admin, 'bullying.view') && (
                                                <Link
                                                    href={`${portalBase}/pengaduan-bullying`}
                                                    onClick={() => setNotifOpen(false)}
                                                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                                                >
                                                    <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                                                    Buka Laporan Perundungan
                                                </Link>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-100 p-1.5">
                                            {notificationItems.map((item) => {
                                                const Icon = item.icon;
                                                const toneBox =
                                                    item.tone === 'rose'
                                                        ? 'bg-rose-50 text-rose-600'
                                                        : item.tone === 'amber'
                                                          ? 'bg-amber-50 text-amber-600'
                                                          : item.tone === 'sky'
                                                            ? 'bg-sky-50 text-sky-600'
                                                            : 'bg-slate-100 text-slate-600';
                                                const tonePill =
                                                    item.tone === 'rose'
                                                        ? 'bg-rose-600 text-white'
                                                        : item.tone === 'amber'
                                                          ? 'bg-amber-500 text-white'
                                                          : 'bg-slate-900 text-white';
                                                return (
                                                    <Link
                                                        key={item.key}
                                                        href={item.href}
                                                        onClick={() => setNotifOpen(false)}
                                                        className="flex items-start gap-3 rounded-lg p-2.5 transition hover:bg-slate-50"
                                                    >
                                                        <div
                                                            className={cn(
                                                                'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                                                                toneBox
                                                            )}
                                                        >
                                                            <Icon className="h-4 w-4" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <p className="truncate text-xs font-bold text-slate-900">
                                                                    {item.label}
                                                                </p>
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                                                                        tonePill
                                                                    )}
                                                                >
                                                                    {item.count}
                                                                </span>
                                                            </div>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                                {item.description}
                                                            </p>
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {isReadOnlyRole && (
                            <span className="hidden rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700 sm:inline-flex">
                                Mode Pengawasan
                            </span>
                        )}
                        {actions}
                    </div>
                </header>

                <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
                    {props.kasNotice && props.kasNotice.status === 'unpaid' && (
                        <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/95 px-4 py-3.5 text-amber-950 shadow-xs sm:flex-row sm:items-center print:hidden">
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700">
                                    <AlertTriangle className="h-4 w-4" />
                                </div>
                                <div className="text-xs leading-relaxed">
                                    <p className="font-bold text-amber-950">
                                        Peringatan Transparansi Kas OSIS ({props.kasNotice.month_label}) — Status Anda: Belum Lunas (Rp{' '}
                                        {props.kasNotice.amount.toLocaleString('id-ID')})
                                        {props.kasNotice.overdue_count > 0
                                            ? ` • +${props.kasNotice.overdue_count} bulan tunggakan`
                                            : ''}
                                    </p>
                                    <p className="mt-0.5 text-amber-900/90">
                                        Silakan serahkan iuran kas ke Bendahara OSIS (<strong>{props.kasNotice.bendahara_name}</strong>).
                                        Saldo kas OSIS terbuka saat ini:{' '}
                                        <strong className="font-mono">
                                            Rp {props.kasNotice.balance.toLocaleString('id-ID')}
                                        </strong>{' '}
                                        <span className="text-amber-800/80">
                                            (Masuk bulan ini: Rp {props.kasNotice.month_income.toLocaleString('id-ID')} • Keluar: Rp{' '}
                                            {props.kasNotice.month_expense.toLocaleString('id-ID')})
                                        </span>
                                    </p>
                                </div>
                            </div>
                            {hasPermission(admin, 'finance.view') && !url.startsWith(`${portalBase}/keuangan`) && (
                                <Link
                                    href={`${portalBase}/keuangan`}
                                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white transition hover:bg-amber-700"
                                >
                                    <Wallet className="h-3.5 w-3.5" />
                                    Cek Transparansi Kas
                                </Link>
                            )}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
