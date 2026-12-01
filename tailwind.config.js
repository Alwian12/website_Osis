/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ['selector', '.dark-editorial'],
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.{ts,tsx}',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                display: ['"Space Grotesk"', '"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
            },
            colors: {
                // Modern Dark Editorial — Adapted to OSIS SMK Negeri 1 Air Putih Emblem
                obsidian: '#0B0D0E',
                charcoal: '#14171A',
                graphite: '#1B1F23',
                'dark-border': '#2A3036',
                'osis-gold': '#F4C430',
                'osis-gold-hover': '#E5B520',
                'steel-muted': '#8FA3B0',
                ivory: '#F3F4F1',
                'muted-gray': '#A1A8AE',
                'dim-gray': '#707880',

                // Harmonized light-to-dark semantic scale (safe in both Light & Dark modes)
                sage: {
                    50: '#F4F6F8',
                    100: '#E7ECF1',
                    200: '#CBD3DC',
                    300: '#94A3B8',
                    400: '#64748B',
                    500: '#475569',
                    600: '#1E293B',
                    700: '#0F172A',
                    800: '#0F172A',
                    900: '#0B0D0E',
                },
                navy: {
                    950: '#0B0D0E',
                    900: '#0B0D0E',
                    800: '#14171A',
                    700: '#1B1F23',
                },
                canvas: '#0B0D0E',
                surface: '#14171A',
                body: '#A1A8AE',
                muted: '#707880',
            },
            boxShadow: {
                soft: '0 4px 20px rgba(0, 0, 0, 0.38)',
                card: '0 2px 10px rgba(0, 0, 0, 0.30)',
                elevated: '0 20px 50px -12px rgba(0, 0, 0, 0.68)',
            },
        },
    },
    plugins: [],
};
