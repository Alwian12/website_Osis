import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Ultra-lightweight Reveal (0 KB external animation runtime).
 * Renders immediately on low-end / dual-core devices with pure CSS opacity transition.
 */
export function Reveal({
    children,
    className,
}: {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    y?: number;
}) {
    return <div className={className}>{children}</div>;
}

/**
 * Lightweight numeric display without continuous 60fps rAF loops on Dual-Core CPUs.
 */
export function AnimatedCounter({
    value,
    className,
}: {
    value: number;
    duration?: number;
    className?: string;
}) {
    const [display, setDisplay] = useState(value);
    const initialized = useRef(false);

    useEffect(() => {
        if (!initialized.current) {
            initialized.current = true;
            setDisplay(value);
            return;
        }
        setDisplay(value);
    }, [value]);

    return <span className={cn('tabular-nums', className)}>{display}</span>;
}

export function SkeletonBlock({ className }: { className?: string }) {
    return <div className={cn('rounded-xl bg-[#CBD5E1]/70', className)} />;
}

export function SkeletonCard({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                'space-y-3 rounded-2xl border border-[#CFD8E2] bg-[#F7F8FA] p-5 shadow-card',
                className
            )}
        >
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-6 w-3/4" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-2/3" />
        </div>
    );
}
