import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function Reveal({
    children,
    className,
    delay = 0,
    y = 18,
}: {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    y?: number;
}) {
    const prefersReduced = useReducedMotion();

    if (prefersReduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function AnimatedCounter({
    value,
    duration = 700,
    className,
}: {
    value: number;
    duration?: number;
    className?: string;
}) {
    const ref = useRef<HTMLSpanElement | null>(null);
    const inView = useInView(ref, { once: true, amount: 0.3 });
    const prefersReduced = useReducedMotion();
    const [display, setDisplay] = useState(prefersReduced ? value : 0);

    useEffect(() => {
        if (prefersReduced) {
            setDisplay(value);
            return;
        }
        if (!inView) return;

        let rafId = 0;
        const start = performance.now();
        const from = 0;
        const to = Math.max(0, Math.round(value));

        const tick = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(from + (to - from) * eased));
            if (progress < 1) {
                rafId = requestAnimationFrame(tick);
            }
        };

        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, [inView, value, duration, prefersReduced]);

    return (
        <span ref={ref} className={cn('tabular-nums', className)}>
            {display}
        </span>
    );
}

export function SkeletonBlock({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                'animate-pulse rounded-xl bg-[#CBD5E1]/70',
                className
            )}
        />
    );
}

export function SkeletonCard({ className }: { className?: string }) {
    return (
        <div
            className={cn(
                'rounded-2xl border border-[#CFD8E2] bg-[#F7F8FA] p-5 shadow-card space-y-3',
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

