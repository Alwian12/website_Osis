import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { toast } from 'sonner';

export function ShareButtons({ title, className = '' }: { title: string; className?: string }) {
    const [copied, setCopied] = useState(false);

    const getShareUrl = () => (typeof window !== 'undefined' ? window.location.href : '');

    const handleWhatsApp = () => {
        const url = getShareUrl();
        const text = `${title} — OSIS SMK Negeri 1 Air Putih\n${url}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(getShareUrl());
            setCopied(true);
            toast.success('Tautan berhasil disalin!');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Gagal menyalin tautan.');
        }
    };

    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`}>
            <button
                type="button"
                onClick={handleWhatsApp}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"
            >
                <Share2 className="h-3.5 w-3.5" />
                Bagikan ke WhatsApp
            </button>
            <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--ed-border)] bg-[var(--ed-surface-alt)] px-3 text-xs font-semibold text-[var(--ed-text)] transition hover:border-[#F4C430]"
            >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Salin Link'}
            </button>
        </div>
    );
}

