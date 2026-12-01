import { usePage } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { usePublicTheme } from '@/lib/theme';

const DARK_STATUS_MAP: Record<string, { label: string; className: string }> = {
    draft: { label: 'Draft', className: 'bg-[#1B1F23] text-[#A1A8AE] border-[#2A3036]' },
    upcoming: { label: 'Akan Berlangsung', className: 'bg-sky-500/15 text-sky-300 border-sky-500/35' },
    ongoing: { label: 'Berlangsung', className: 'bg-[#F4C430]/15 text-[#F4C430] border-[#F4C430]/40' },
    completed: { label: 'Selesai', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
    archived: { label: 'Diarsipkan', className: 'bg-[#1B1F23] text-[#707880] border-[#2A3036]' },
    published: { label: 'Terbit', className: 'bg-[#F4C430]/15 text-[#F4C430] border-[#F4C430]/40' },
    scheduled: { label: 'Terjadwal', className: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35' },
    open: { label: 'Dibuka', className: 'bg-[#F4C430]/15 text-[#F4C430] border-[#F4C430]/40' },
    closed: { label: 'Ditutup', className: 'bg-rose-500/15 text-rose-300 border-rose-500/35' },
    unavailable: { label: 'Belum Tersedia', className: 'bg-[#1B1F23] text-[#707880] border-[#2A3036]' },
    pending_verification: { label: 'Menunggu Verifikasi', className: 'bg-amber-500/15 text-[#F4C430] border-[#F4C430]/35' },
    pending_review: { label: 'Menunggu Review', className: 'bg-amber-500/15 text-[#F4C430] border-[#F4C430]/35' },
    under_review: { label: 'Sedang Diperiksa', className: 'bg-sky-500/15 text-sky-300 border-sky-500/35' },
    needs_revision: { label: 'Perlu Revisi', className: 'bg-orange-500/15 text-orange-300 border-orange-500/35' },
    accepted: { label: 'Diterima', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
    rejected: { label: 'Ditolak', className: 'bg-rose-500/15 text-rose-300 border-rose-500/35' },
    new: { label: 'Baru', className: 'bg-rose-500/15 text-rose-300 border-rose-500/35' },
    awaiting_info: { label: 'Menunggu Info', className: 'bg-amber-500/15 text-[#F4C430] border-[#F4C430]/35' },
    resolved: { label: 'Selesai', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' },
    individual: { label: 'Individu', className: 'bg-[#8FA3B0]/15 text-[#8FA3B0] border-[#8FA3B0]/40' },
    team: { label: 'Tim / Kelompok', className: 'bg-teal-500/15 text-teal-300 border-teal-500/35' },
};

const LIGHT_STATUS_MAP: Record<string, { label: string; className: string }> = {
    draft: { label: 'Draft', className: 'bg-slate-100 text-slate-700 border-slate-200' },
    upcoming: { label: 'Akan Berlangsung', className: 'bg-sky-50 text-sky-700 border-sky-200' },
    ongoing: { label: 'Berlangsung', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    completed: { label: 'Selesai', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    archived: { label: 'Diarsipkan', className: 'bg-stone-100 text-stone-600 border-stone-200' },
    published: { label: 'Terbit', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    scheduled: { label: 'Terjadwal', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    open: { label: 'Dibuka', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    closed: { label: 'Ditutup', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    unavailable: { label: 'Belum Tersedia', className: 'bg-slate-100 text-slate-600 border-slate-200' },
    pending_verification: { label: 'Menunggu Verifikasi', className: 'bg-amber-50 text-amber-800 border-amber-200' },
    pending_review: { label: 'Menunggu Review', className: 'bg-amber-50 text-amber-800 border-amber-200' },
    under_review: { label: 'Sedang Diperiksa', className: 'bg-sky-50 text-sky-700 border-sky-200' },
    needs_revision: { label: 'Perlu Revisi', className: 'bg-orange-50 text-orange-700 border-orange-200' },
    accepted: { label: 'Diterima', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    rejected: { label: 'Ditolak', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    new: { label: 'Baru', className: 'bg-rose-50 text-rose-700 border-rose-200' },
    awaiting_info: { label: 'Menunggu Info', className: 'bg-amber-50 text-amber-800 border-amber-200' },
    resolved: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    individual: { label: 'Individu', className: 'bg-slate-100 text-slate-700 border-slate-200' },
    team: { label: 'Tim / Kelompok', className: 'bg-teal-50 text-teal-700 border-teal-200' },
};

export function StatusBadge({
    status,
    customLabel,
    className,
}: {
    status?: string | null;
    customLabel?: string;
    className?: string;
}) {
    const { theme } = usePublicTheme();
    const portalRegex = /^\/(admin|ketua|sekretaris|bendahara|sekbid|bk|pembina|login)(\/|$)/;
    let isAdmin = theme === 'light';
    try {
        if (portalRegex.test(usePage().url)) isAdmin = true;
    } catch {
        if (typeof window !== 'undefined' && portalRegex.test(window.location.pathname)) isAdmin = true;
    }

    const key = status || 'unavailable';
    const map = isAdmin ? LIGHT_STATUS_MAP : DARK_STATUS_MAP;
    const meta = map[key] || {
        label: key,
        className: isAdmin
            ? 'bg-slate-100 text-slate-700 border-slate-200'
            : 'bg-[#1B1F23] text-[#A1A8AE] border-[#2A3036]',
    };

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-medium whitespace-nowrap',
                isAdmin ? 'rounded-full text-xs' : 'rounded-[4px] font-mono text-[11px]',
                meta.className,
                className
            )}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-85" />
            {customLabel ?? meta.label}
        </span>
    );
}
