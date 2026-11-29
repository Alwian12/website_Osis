import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Link, usePage } from '@inertiajs/react';
import { X, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePublicTheme } from '@/lib/theme';

const INTERNAL_PORTAL_REGEX = /^\/(admin|ketua|sekretaris|bendahara|sekbid|bk|pembina|login)(\/|$)/;

function useIsAdminTheme(): boolean {
    const { theme } = usePublicTheme();
    try {
        const { url } = usePage();
        if (INTERNAL_PORTAL_REGEX.test(url)) return true;
        return theme === 'light';
    } catch {
        if (typeof window !== 'undefined' && INTERNAL_PORTAL_REGEX.test(window.location.pathname)) return true;
        return theme === 'light';
    }
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
}

export function Button({
    className,
    variant = 'primary',
    size = 'md',
    type = 'button',
    ...props
}: ButtonProps) {
    const isAdmin = useIsAdminTheme();

    const variants = isAdmin
        ? {
              primary: 'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950 shadow-xs font-semibold',
              secondary: 'bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200',
              outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900',
              ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-xs',
          }
        : {
              primary: 'bg-[#F4C430] text-[#0B0D0E] hover:bg-[#E5B520] active:bg-[#D4A418] font-bold',
              secondary: 'bg-[#1B1F23] text-[#F3F4F1] border border-[#2A3036] hover:bg-[#24292F]',
              outline: 'border border-[#2A3036] bg-transparent text-[#F3F4F1] hover:border-[#8FA3B0] hover:bg-[#1B1F23]',
              ghost: 'text-[#A1A8AE] hover:bg-[#1B1F23] hover:text-[#F3F4F1]',
              danger: 'bg-rose-600 text-white hover:bg-rose-700',
          };

    const sizes = {
        sm: isAdmin ? 'h-8 px-3 text-xs rounded-lg gap-1.5' : 'h-8 px-3 text-xs rounded-[6px] gap-1.5',
        md: isAdmin ? 'h-10 px-4 text-sm rounded-lg gap-2' : 'h-10 px-4 text-sm rounded-[6px] gap-2',
        lg: isAdmin ? 'h-11 px-5 text-sm rounded-lg gap-2' : 'h-11 px-5 text-sm rounded-[6px] gap-2',
    };

    return (
        <button
            type={type}
            className={cn(
                'inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
                isAdmin ? 'focus-visible:ring-2 focus-visible:ring-slate-900/20' : 'focus-visible:ring-2 focus-visible:ring-[#F4C430]/50',
                variants[variant],
                sizes[size],
                className
            )}
            {...props}
        />
    );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
    ({ className, ...props }, ref) => {
        const isAdmin = useIsAdminTheme();
        return (
            <input
                ref={ref}
                className={cn(
                    isAdmin
                        ? 'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-100'
                        : 'flex h-10 w-full rounded-[6px] border border-[#2A3036] bg-[#0B0D0E] px-3.5 py-2 text-sm text-[#F3F4F1] placeholder:text-[#707880] transition focus:border-[#F4C430] focus:outline-none focus:ring-1 focus:ring-[#F4C430]/40 disabled:cursor-not-allowed disabled:bg-[#14171A] disabled:opacity-60',
                    className
                )}
                {...props}
            />
        );
    }
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
    HTMLTextAreaElement,
    React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
    const isAdmin = useIsAdminTheme();
    return (
        <textarea
            ref={ref}
            className={cn(
                isAdmin
                    ? 'flex min-h-[96px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-100'
                    : 'flex min-h-[96px] w-full rounded-[6px] border border-[#2A3036] bg-[#0B0D0E] px-3.5 py-2.5 text-sm text-[#F3F4F1] placeholder:text-[#707880] transition focus:border-[#F4C430] focus:outline-none focus:ring-1 focus:ring-[#F4C430]/40 disabled:cursor-not-allowed disabled:bg-[#14171A] disabled:opacity-60',
                className
            )}
            {...props}
        />
    );
});
Textarea.displayName = 'Textarea';

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
    const isAdmin = useIsAdminTheme();
    return (
        <select
            className={cn(
                isAdmin
                    ? 'flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:cursor-not-allowed disabled:bg-slate-100'
                    : 'flex h-10 w-full rounded-[6px] border border-[#2A3036] bg-[#0B0D0E] px-3 py-2 text-sm text-[#F3F4F1] transition focus:border-[#F4C430] focus:outline-none focus:ring-1 focus:ring-[#F4C430]/40 disabled:cursor-not-allowed disabled:bg-[#14171A] disabled:opacity-60',
                className
            )}
            {...props}
        />
    );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
    const isAdmin = useIsAdminTheme();
    return (
        <label
            className={cn(
                isAdmin
                    ? 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600'
                    : 'mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#A1A8AE]',
                className
            )}
            {...props}
        />
    );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    const isAdmin = useIsAdminTheme();
    return (
        <div
            className={cn(
                isAdmin
                    ? 'rounded-xl border border-[#CBD3DC] bg-[#FCFDFF] text-[#131A22] shadow-xs'
                    : 'rounded-[8px] border border-[#2A3036] bg-[#14171A] text-[#F3F4F1] shadow-card',
                className
            )}
            {...props}
        />
    );
}

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    maxWidth = 'max-w-xl',
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: React.ReactNode;
    maxWidth?: string;
}) {
    const isAdmin = useIsAdminTheme();
    return (
        <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <Dialog.Portal>
                <Dialog.Overlay
                    className={cn(
                        'fixed inset-0 z-50 backdrop-blur-[2px]',
                        isAdmin ? 'bg-slate-900/45' : 'bg-black/75'
                    )}
                />
                <Dialog.Content
                    className={cn(
                        'fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-6 shadow-elevated focus:outline-none',
                        isAdmin
                            ? 'admin-light rounded-2xl border border-slate-200 bg-white text-slate-900'
                            : 'rounded-[8px] border border-[#2A3036] bg-[#14171A] text-[#F3F4F1]',
                        maxWidth
                    )}
                >
                    <div
                        className={cn(
                            'mb-5 flex items-start justify-between gap-4 border-b pb-4',
                            isAdmin ? 'border-slate-200' : 'border-[#2A3036]'
                        )}
                    >
                        <div>
                            <Dialog.Title
                                className={cn(
                                    'font-display text-lg font-bold',
                                    isAdmin ? 'text-slate-900' : 'text-[#F3F4F1]'
                                )}
                            >
                                {title}
                            </Dialog.Title>
                            {description && (
                                <Dialog.Description
                                    className={cn('mt-1 text-sm', isAdmin ? 'text-slate-500' : 'text-[#A1A8AE]')}
                                >
                                    {description}
                                </Dialog.Description>
                            )}
                        </div>
                        <Dialog.Close asChild>
                            <button
                                type="button"
                                aria-label="Tutup dialog"
                                className={cn(
                                    'rounded-lg p-1.5 transition',
                                    isAdmin
                                        ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                                        : 'text-[#A1A8AE] hover:bg-[#1B1F23] hover:text-[#F3F4F1]'
                                )}
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </Dialog.Close>
                    </div>
                    {children}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

export function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return <p className="mt-1 text-xs font-medium text-rose-500">{message}</p>;
}

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Ya, Lanjutkan',
    variant = 'danger',
    loading = false,
}: {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    variant?: 'danger' | 'primary';
    loading?: boolean;
}) {
    const isAdmin = useIsAdminTheme();
    return (
        <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
            <p className={cn('text-sm leading-relaxed', isAdmin ? 'text-slate-600' : 'text-[#A1A8AE]')}>
                {description}
            </p>
            <div
                className={cn(
                    'mt-6 flex justify-end gap-2 border-t pt-4',
                    isAdmin ? 'border-slate-200' : 'border-[#2A3036]'
                )}
            >
                <Button variant="outline" onClick={onClose} disabled={loading}>
                    Batal
                </Button>
                <Button
                    variant={variant === 'danger' ? 'danger' : 'primary'}
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading ? 'Memproses...' : confirmLabel}
                </Button>
            </div>
        </Modal>
    );
}

export function EmptyState({
    title,
    description,
    action,
}: {
    title: string;
    description: string;
    action?: React.ReactNode;
}) {
    const isAdmin = useIsAdminTheme();
    return (
        <div
            className={cn(
                'flex flex-col items-center justify-center border border-dashed px-6 py-14 text-center',
                isAdmin
                    ? 'rounded-xl border-slate-300 bg-white'
                    : 'rounded-[8px] border-[#2A3036] bg-[#14171A]'
            )}
        >
            <div
                className={cn(
                    'mb-3 flex h-12 w-12 items-center justify-center',
                    isAdmin
                        ? 'rounded-xl bg-slate-100 text-slate-500'
                        : 'rounded-[6px] border border-[#2A3036] bg-[#1B1F23] text-[#8FA3B0]'
                )}
            >
                <Inbox className="h-6 w-6" />
            </div>
            <h4 className={cn('font-display text-base font-semibold', isAdmin ? 'text-slate-900' : 'text-[#F3F4F1]')}>
                {title}
            </h4>
            <p className={cn('mt-1 max-w-md text-sm', isAdmin ? 'text-slate-500' : 'text-[#A1A8AE]')}>
                {description}
            </p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function Pagination({
    links,
}: {
    links: Array<{ url: string | null; label: string; active: boolean }>;
}) {
    const isAdmin = useIsAdminTheme();
    if (!links || links.length <= 3) return null;

    return (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5">
            {links.map((link, idx) => {
                const label = link.label
                    .replace('&laquo; Previous', 'Sebelumnya')
                    .replace('Next &raquo;', 'Berikutnya');

                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            className={cn(
                                'inline-flex h-9 min-w-[36px] items-center justify-center px-3 text-xs',
                                isAdmin ? 'rounded-lg text-slate-400' : 'rounded-[6px] font-mono text-[#707880]'
                            )}
                        >
                            {label}
                        </span>
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        className={cn(
                            'inline-flex h-9 min-w-[36px] items-center justify-center px-3 text-xs font-semibold transition',
                            isAdmin
                                ? link.active
                                    ? 'rounded-lg bg-slate-900 text-white'
                                    : 'rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                : link.active
                                  ? 'rounded-[6px] bg-[#F4C430] font-mono font-bold text-[#0B0D0E]'
                                  : 'rounded-[6px] border border-[#2A3036] bg-[#14171A] font-mono text-[#A1A8AE] hover:border-[#8FA3B0] hover:text-[#F3F4F1]'
                        )}
                    >
                        {label}
                    </Link>
                );
            })}
        </div>
    );
}
