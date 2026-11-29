import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

interface AuthLayoutProps {
    title: string;
    subtitle?: string;
    badge?: string;
    children: React.ReactNode;
}

export default function AuthLayout({
    title,
    subtitle = 'Portal Internal Pengurus OSIS SMK Negeri 1 Air Putih',
    children,
}: AuthLayoutProps) {
    return (
        <>
            <Head title={title} />
            <div className="admin-light flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
                <header className="border-b border-slate-200 bg-white">
                    <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
                        <Link href="/" className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1">
                                <img
                                    src="/images/logo-osis.png"
                                    alt="Logo OSIS SMK Negeri 1 Air Putih"
                                    className="h-full w-full object-contain"
                                />
                            </div>
                            <div className="leading-tight">
                                <p className="font-display text-sm font-bold tracking-tight text-slate-900">
                                    OSIS SMK Negeri 1 Air Putih
                                </p>
                                <p className="text-[11px] font-medium text-slate-500">
                                    Portal Internal Pengurus • 2026/2027
                                </p>
                            </div>
                        </Link>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Beranda Publik
                        </Link>
                    </div>
                </header>

                <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
                        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-7 text-center">
                            <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                                <img
                                    src="/images/logo-osis.png"
                                    alt="Logo OSIS SMK Negeri 1 Air Putih"
                                    className="h-full w-full object-contain"
                                />
                            </div>
                            <h1 className="font-display text-xl font-bold text-slate-900">{title}</h1>
                            <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>
                        </div>

                        <div className="p-6 sm:p-7">{children}</div>
                    </div>
                </main>
            </div>
        </>
    );
}
