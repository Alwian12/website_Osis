import React from 'react';
import { Head } from '@inertiajs/react';
import { Download, FileText } from 'lucide-react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, EmptyState } from '@/components/ui/primitives';
import { formatDate } from '@/lib/utils';

export default function PublicDocuments({
    documents,
}: {
    documents: Array<{
        id: number;
        title: string;
        description?: string | null;
        category: string;
        original_filename: string;
        file_size: number;
        created_at: string;
    }>;
}) {
    const formatSize = (bytes: number) =>
        bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

    return (
        <PublicLayout>
            <Head title="Dokumen Publik & AD/ART" />

            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">Dokumen Resmi</p>
                    <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#26354B]">
                        AD/ART & Dokumen Publik OSIS
                    </h1>
                    <p className="mt-2 text-sm text-[#718096]">
                        Kumpulan dokumen resmi yang ditetapkan terbuka untuk siswa, guru, dan warga sekolah.
                    </p>
                </div>

                {documents.length === 0 ? (
                    <EmptyState
                        title="Belum ada dokumen publik"
                        description="Dokumen publik seperti AD/ART, panduan kegiatan, dan formulir resmi akan tampil di sini."
                    />
                ) : (
                    <div className="space-y-3">
                        {documents.map((doc) => (
                            <Card key={doc.id} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                                <div className="flex items-start gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-50 text-sage-700">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-bold text-[#26354B]">{doc.title}</h2>
                                        {doc.description && (
                                            <p className="mt-0.5 text-xs text-[#718096]">{doc.description}</p>
                                        )}
                                        <p className="mt-1 text-[11px] text-[#718096]">
                                            {doc.original_filename} • {formatSize(doc.file_size)} •{' '}
                                            {formatDate(doc.created_at)}
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href={`/dokumen/${doc.id}/unduh`}
                                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-sage-600 px-4 text-xs font-semibold text-white transition hover:bg-sage-700"
                                >
                                    <Download className="h-3.5 w-3.5" /> Unduh
                                </a>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </PublicLayout>
    );
}

