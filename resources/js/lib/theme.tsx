import { useEffect, useState } from 'react';

export type PublicTheme = 'light' | 'dark';

const STORAGE_KEY = 'osis_public_theme';
const EVENT_NAME = 'osis-public-theme-change';

export function getStoredPublicTheme(): PublicTheme {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
}

export function applyPublicTheme(theme: PublicTheme): void {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(STORAGE_KEY, theme);
    document.documentElement.dataset.publicTheme = theme;
    window.dispatchEvent(new CustomEvent<PublicTheme>(EVENT_NAME, { detail: theme }));
}

export function usePublicTheme() {
    const [theme, setTheme] = useState<PublicTheme>(() => getStoredPublicTheme());

    useEffect(() => {
        document.documentElement.dataset.publicTheme = theme;
        const onChange = (e: Event) => {
            const detail = (e as CustomEvent<PublicTheme>).detail;
            if (detail === 'light' || detail === 'dark') {
                setTheme(detail);
            }
        };
        window.addEventListener(EVENT_NAME, onChange);
        return () => window.removeEventListener(EVENT_NAME, onChange);
    }, [theme]);

    const toggleTheme = () => {
        const next: PublicTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        applyPublicTheme(next);
    };

    return { theme, setTheme: applyPublicTheme, toggleTheme };
}

