import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Award, Calendar, MapPin, Phone, Sparkles, Trophy, User, ArrowUpRight } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { formatDate, storageUrl } from '@/lib/utils';

interface ExtracurricularItem {
    id: number;
    name: string;
    slug: string;
    category: string;
    coach_name?: string | null;
    schedule?: string | null;
    location?: string | null;
    contact_info?: string | null;
    description?: string | null;
    achievements?: string | null;
}

interface AchievementArticle {
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    cover_image?: string | null;
    published_at?: string | null;
    author?: { name: string } | null;
}

export default function PublicExtracurriculars({
    extracurriculars,
    categories,
    achievements,
    filters,
}: {
    extracurriculars: ExtracurricularItem[];
    categories: string[];
    achievements: AchievementArticle[];
    filters: { category?: string };
}) {
    const setCategory = (category: string) => {
        router.get('/ekstrakurikuler', category ? { category } : {}, { preserveState: true, preserveScroll: true });
    };

    return (
        <PublicLayout>
            <Head title="Ekstrakurikuler & Prestasi Siswa — SMKN 1 Air Putih" />

            <section className="bg-midnight-hero border-b border-white/10 py-14 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#F4C430]/35 bg-[#F4C430]/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#F4C430]">
                        <Sparkles className="h-3 w-3" /> Bakat, Minat &amp; Prestasi
                    </span>
                    <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                        Ekstrakurikuler &amp; Papan Prestasi Siswa
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-slate-300">
                        Temukan wadah pengembangan bakat di SMK Negeri 1 Air Putih lengkap dengan jadwal latihan,
                        pembina, serta etalase kebanggaan prestasi siswa-siswi sekolah kita.
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                {/* Category Filters */}
                <div className="mb-7 flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setCategory('')}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                            !filters.category
                                ? 'border-[#F4C430] bg-[#F4C430] text-[#0B0D0E]'
                                : 'border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] hover:border-[#F4C430]/60'
                        }`}
                    >
                        Semua Ekskul ({extracurriculars.length})
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                                filters.category === cat
                                    ? 'border-[#F4C430] bg-[#F4C430] text-[#0B0D0E]'
                                    : 'border-[var(--ed-border)] bg-[var(--ed-surface)] text-[var(--ed-text)] hover:border-[#F4C430]/60'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Ekskul Grid */}
                {extracurriculars.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-10 text-center">
                        <p className="text-sm font-semibold text-[var(--ed-text)]">
                            Belum ada ekstrakurikuler pada kategori ini.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {extracurriculars.map((ek) => (
                            <div
                                key={ek.id}
                                className="flex flex-col justify-between rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] p-6 transition hover:border-[#F4C430]/60"
                            >
                                <div>
                                    <span className="inline-flex rounded-full border border-[#F4C430]/35 bg-[#F4C430]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--ed-accent)]">
                                        {ek.category}
                                    </span>
                                    <h2 className="font-display mt-3 text-lg font-extrabold text-[var(--ed-text)]">
                                        {ek.name}
                                    </h2>
                                    {ek.description && (
                                        <p className="mt-2 text-xs leading-relaxed text-[var(--ed-muted)]">
                                            {ek.description}
                                        </p>
                                    )}

                                    <div className="mt-4 space-y-1.5 border-t border-[var(--ed-border)] pt-4 text-xs text-[var(--ed-text)]/90">
                                        {ek.coach_name && (
                                            <p className="flex items-center gap-2">
                                                <User className="h-3.5 w-3.5 shrink-0 text-[var(--ed-accent)]" />
                                                <span>Pembina: <strong>{ek.coach_name}</strong></span>
                                            </p>
                                        )}
                                        {ek.schedule && (
                                            <p className="flex items-center gap-2">
                                                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--ed-accent)]" />
                                                <span>{ek.schedule}</span>
                                            </p>
                                        )}
                                        {ek.location && (
                                            <p className="flex items-center gap-2">
                                                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--ed-accent)]" />
                                                <span>{ek.location}</span>
                                            </p>
                                        )}
                                        {ek.contact_info && (
                                            <p className="flex items-center gap-2">
                                                <Phone className="h-3.5 w-3.5 shrink-0 text-[var(--ed-accent)]" />
                                                <span>Daftar: {ek.contact_info}</span>
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {ek.achievements && (
                                    <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                                        <p className="flex items-center gap-1.5 font-bold">
                                            <Award className="h-3.5 w-3.5" /> Sorotan Prestasi
                                        </p>
                                        <p className="mt-1 leading-relaxed">{ek.achievements}</p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Hall of Fame / Papan Prestasi Siswa */}
                <section className="mt-14 border-t border-[var(--ed-border)] pt-12">
                    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[var(--ed-accent)]">
                                HALL OF FAME
                            </span>
                            <h2 className="font-display mt-1 flex items-center gap-2 text-2xl font-extrabold text-[var(--ed-text)]">
                                <Trophy className="h-6 w-6 text-[#F4C430]" />
                                Papan Prestasi Siswa SMKN 1 Air Putih
                            </h2>
                            <p className="mt-1 text-sm text-[var(--ed-muted)]">
                                Liputan resmi prestasi akademik, LKS, olahraga, dan seni siswa-siswi kami.
                            </p>
                        </div>
                        <Link
                            href="/berita?category=prestasi"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ed-accent)] hover:underline"
                        >
                            Lihat Semua Berita Prestasi <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    {achievements.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[var(--ed-border)] bg-[var(--ed-surface)] p-8 text-center">
                            <p className="text-sm font-semibold text-[var(--ed-text)]">
                                Belum ada berita berkategori Prestasi yang dipublikasikan.
                            </p>
                            <p className="mt-1 text-xs text-[var(--ed-muted)]">
                                Pengurus OSIS dapat menerbitkan berita dengan kategori &ldquo;Prestasi Siswa&rdquo; agar
                                otomatis tampil di etalase ini.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                            {achievements.map((a) => {
                                const img = storageUrl(a.cover_image);
                                return (
                                    <Link
                                        key={a.id}
                                        href={`/berita/${a.slug}`}
                                        className="group overflow-hidden rounded-2xl border border-[var(--ed-border)] bg-[var(--ed-surface)] transition hover:border-[#F4C430]/70"
                                    >
                                        {img && (
                                            <img
                                                src={img}
                                                alt={a.title}
                                                className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                                            />
                                        )}
                                        <div className="p-5">
                                            <p className="font-mono text-[10px] font-bold uppercase text-[var(--ed-accent)]">
                                                Prestasi • {formatDate(a.published_at)}
                                            </p>
                                            <h3 className="font-display mt-1.5 text-base font-bold text-[var(--ed-text)] group-hover:text-[var(--ed-accent)]">
                                                {a.title}
                                            </h3>
                                            {a.excerpt && (
                                                <p className="mt-1.5 line-clamp-2 text-xs text-[var(--ed-muted)]">
                                                    {a.excerpt}
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </PublicLayout>
    );
}

