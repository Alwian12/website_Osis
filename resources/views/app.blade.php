<!DOCTYPE html>
<html lang="id" data-public-theme="light">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Portal resmi OSIS SMK Negeri 1 Air Putih, Kabupaten Batu Bara — profil organisasi, struktur 51 pengurus, program kerja 6 seksi bidang, berita kegiatan, dokumentasi, aspirasi siswa, dan portal perlombaan.">
    <meta property="og:type" content="website">
    <meta property="og:title" content="{{ config('app.name', 'OSIS SMK Negeri 1 Air Putih') }}">
    <meta property="og:description" content="Portal Digital Resmi OSIS SMK Negeri 1 Air Putih Masa Bakti 2026/2027.">
    <meta property="og:image" content="{{ url('/images/logo-osis.png') }}">
    <link rel="canonical" href="{{ url()->current() }}">
    @if(request()->is('admin*', 'ketua*', 'sekretaris*', 'bendahara*', 'sekbid*', 'bk*', 'pembina*', 'login'))
    <meta name="robots" content="noindex, nofollow">
    @endif
    <link rel="icon" type="image/png" sizes="256x256" href="/images/favicon-osis.png?v=2">
    <link rel="apple-touch-icon" href="/images/favicon-osis.png?v=2">
    <title inertia>{{ config('app.name', 'OSIS SMK Negeri 1 Air Putih') }}</title>
    <script>
        (function () {
            try {
                var saved = localStorage.getItem('osis_public_theme');
                document.documentElement.dataset.publicTheme = saved === 'dark' ? 'dark' : 'light';
            } catch (e) {}
        })();
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap">
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
    <noscript><link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet"></noscript>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body class="bg-[#EAEEF2] text-[#131A22] antialiased selection:bg-[#F4C430] selection:text-[#0B0D0E]">
    @inertia
</body>
</html>
