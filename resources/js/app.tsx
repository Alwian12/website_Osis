import '../css/app.css';

import { createInertiaApp, router } from '@inertiajs/react';
import { MotionConfig } from 'framer-motion';
import { createRoot } from 'react-dom/client';
import { Toaster, toast } from 'sonner';

const appName = import.meta.env.VITE_APP_NAME || 'OSIS SMK Negeri 1 Air Putih';

const pages = import.meta.glob('./pages/**/*.tsx');

const PORTAL_PATTERN = /^\/(admin|ketua|sekretaris|bendahara|sekbid|bk|pembina)(\/|$)/;

// 1. Dynamically keep internal /admin/... calls routed to the active role portal (/ketua, /sekretaris, /bendahara, /sekbid, /bk, /pembina)
// 2. Preserve scroll & state on portal CRUD mutations so pages update in place with a clean toast instead of flickering/reloading
router.on('before', (event) => {
    const visit = event.detail.visit;
    const currentMatch = window.location.pathname.match(PORTAL_PATTERN);
    const activePortal = currentMatch ? currentMatch[1] : null;

    if (
        activePortal &&
        activePortal !== 'admin' &&
        visit.url.pathname.startsWith('/admin/') &&
        visit.url.pathname !== '/admin/login'
    ) {
        visit.url.pathname = visit.url.pathname.replace(/^\/admin/, `/${activePortal}`);
    }

    const pathname = visit.url.pathname;
    const isMutation = visit.method !== 'get';
    const isAuthRoute =
        pathname === '/login' ||
        pathname === '/admin/login' ||
        pathname.endsWith('/logout');

    if (isMutation && PORTAL_PATTERN.test(pathname) && !isAuthRoute) {
        visit.preserveScroll = true;
        visit.preserveState = true;
    }
});

// Unified flash notification listener — reliably shows toast on every CRUD response
router.on('success', (event) => {
    const flash = (
        event.detail.page.props as { flash?: { success?: string | null; error?: string | null } }
    ).flash;
    if (flash?.success) toast.success(flash.success);
    if (flash?.error) toast.error(flash.error);
});

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: async (name) => {
        const importer = pages[`./pages/${name}.tsx`];
        if (!importer) {
            throw new Error(`Inertia page not found: ./pages/${name}.tsx`);
        }
        return (await importer()) as { default: React.ComponentType };
    },
    setup({ el, App, props }) {
        const initialFlash = (
            props.initialPage.props as { flash?: { success?: string | null; error?: string | null } }
        ).flash;
        if (initialFlash?.success) toast.success(initialFlash.success);
        if (initialFlash?.error) toast.error(initialFlash.error);

        const root = createRoot(el);
        root.render(
            <MotionConfig reducedMotion="user">
                <App {...props} />
                <Toaster position="top-right" richColors closeButton duration={3500} />
            </MotionConfig>
        );
    },
    progress: {
        delay: 350,
        color: '#F4C430',
        showSpinner: false,
    },
});
