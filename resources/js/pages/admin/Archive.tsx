import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { RotateCcw, Calendar, Users, Trophy, Download, Eye, Trash2 } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { hasPermission } from '@/lib/permissions';
import { Button, Card, ConfirmDialog, EmptyState, Modal } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { SharedPageProps } from '@/types';
import { formatDate } from '@/lib/utils';

interface ArchivedParticipant {
    id: number;
    registration_number: string;
    full_name: string;
    class: string;
    team_name?: string | null;
    competition_name: string;
    verification_status: string;
}

interface ArchivedEvent {
    id: number;
    name: string;
    description?: string | null;
    location?: string | null;
    start_date: string;
    end_date: string;
    period_year: string;
    competitions_count: number;
    participants_count: number;
    competitions: Array<{
        id: number;
        name: string;
        competition_type: string;
        participants_count: number;
    }>;
    participants: ArchivedParticipant[];
}

export default function AdminArchive({ archivedEvents }: { archivedEvents: ArchivedEvent[] }) {
    const { props } = usePage<SharedPageProps>();
    const portalBase = `/${props.auth?.admin?.portal_prefix || 'admin'}`;
    const canManage = hasPermission(props.auth?.admin, 'archives.manage');
    const [restoring, setRestoring] = useState<ArchivedEvent | null>(null);
    const [deleting, setDeleting] = useState<ArchivedEvent | null>(null);
    const [viewing, setViewing] = useState<ArchivedEvent | null>(null);

    return (
        <AdminLayout title="Arsip Kegiatan" breadcrumb="Arsip">
            <Head title="Arsip Kegiatan" />

            {archivedEvents.length === 0 ? (
                <EmptyState
                    title="Belum ada kegiatan yang diarsipkan"
                    description="Kegiatan periode sebelumnya yang telah selesai dapat diarsipkan agar tidak bercampur dengan kegiatan aktif."
                />
            ) : (
                <div className="space-y-4">
                    {archivedEvents.map((ev) => (
                        <Card key={ev.id} className="p-6">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-700">
                                            Periode {ev.period_year}
                                        </span>
                                        <StatusBadge status="archived" />
                                    </div>
                                    <h3 className="mt-2 text-lg font-bold text-[#26354B]">{ev.name}</h3>
                                    {ev.description && (
                                        <p className="mt-1 text-xs text-[#718096]">{ev.description}</p>
                                    )}
                                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#34465B]">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Calendar className="h-3.5 w-3.5 text-sage-600" />
                                            {formatDate(ev.start_date)} – {formatDate(ev.end_date)}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <Trophy className="h-3.5 w-3.5 text-sage-600" />
                                            {ev.competitions_count} Cabang Lomba
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <Users className="h-3.5 w-3.5 text-sage-600" />
                                            {ev.participants_count} Total Peserta
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Button variant="secondary" size="sm" onClick={() => setViewing(ev)}>
                                        <Eye className="h-3.5 w-3.5" /> Lihat Peserta
                                    </Button>
                                    <a
                                        href={`${portalBase}/statistik/ekspor?format=xlsx&event_id=${ev.id}`}
                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C9D3DE] bg-white px-3 text-xs font-medium text-[#26354B] hover:bg-[#E7ECF1]"
                                    >
                                        <Download className="h-3.5 w-3.5" /> Excel
                                    </a>
                                    {canManage && (
                                        <>
                                            <Button variant="outline" size="sm" onClick={() => setRestoring(ev)}>
                                                <RotateCcw className="h-3.5 w-3.5" /> Pulihkan
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                                onClick={() => setDeleting(ev)}
                                                title="Hapus Permanen Arsip"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {ev.competitions.length > 0 && (
                                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#DCE3EA] pt-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {ev.competitions.map((c) => (
                                        <div
                                            key={c.id}
                                            className="flex items-center justify-between rounded-xl bg-[#E7ECF1] px-3.5 py-2.5 text-xs"
                                        >
                                            <span className="font-semibold text-[#26354B]">{c.name}</span>
                                            <span className="text-[#718096]">{c.participants_count} peserta</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Card>
                    ))}
                </div>
            )}

            {/* View Archived Participants Modal */}
            <Modal
                open={Boolean(viewing)}
                onClose={() => setViewing(null)}
                title={viewing ? `Rekap Peserta — ${viewing.name}` : 'Rekap Peserta'}
                description={viewing ? `Periode ${viewing.period_year} • Total ${viewing.participants_count} peserta` : ''}
                maxWidth="max-w-3xl"
            >
                {viewing && (
                    viewing.participants.length === 0 ? (
                        <p className="py-8 text-center text-sm text-[#718096]">
                            Tidak ada data peserta tersimpan pada arsip kegiatan ini.
                        </p>
                    ) : (
                        <div className="max-h-[60vh] overflow-auto rounded-xl border border-[#DCE3EA]">
                            <table className="w-full text-left text-xs">
                                <thead className="sticky top-0 bg-[#E7ECF1] font-semibold uppercase text-[#718096]">
                                    <tr>
                                        <th className="px-4 py-2.5">No</th>
                                        <th className="px-4 py-2.5">Nama</th>
                                        <th className="px-4 py-2.5">Kelas</th>
                                        <th className="px-4 py-2.5">Cabang Lomba</th>
                                        <th className="px-4 py-2.5">Tim</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#DCE3EA]">
                                    {viewing.participants.map((p, idx) => (
                                        <tr key={p.id}>
                                            <td className="tabular-nums px-4 py-2.5 text-[#718096]">{idx + 1}</td>
                                            <td className="px-4 py-2.5 font-semibold text-[#26354B]">{p.full_name}</td>
                                            <td className="px-4 py-2.5 font-medium text-sage-800">{p.class}</td>
                                            <td className="px-4 py-2.5 text-[#34465B]">{p.competition_name}</td>
                                            <td className="px-4 py-2.5 text-[#718096]">{p.team_name || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )
                )}
            </Modal>

            <ConfirmDialog
                open={Boolean(restoring)}
                onClose={() => setRestoring(null)}
                onConfirm={() => {
                    if (!restoring) return;
                    router.patch(`/admin/kegiatan/${restoring.id}/pulihkan`, {}, { onFinish: () => setRestoring(null) });
                }}
                title="Pulihkan Kegiatan dari Arsip?"
                description={`Kegiatan "${restoring?.name}" akan diaktifkan kembali beserta cabang lombanya.`}
                confirmLabel="Ya, Pulihkan"
                variant="primary"
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/arsip/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Permanen Arsip Kegiatan?"
                description={`Arsip "${deleting?.name}" beserta seluruh cabang lomba dan ${deleting?.participants_count ?? 0} data peserta di dalamnya akan dihapus permanen. Pastikan kamu sudah mengunduh file Excel jika masih dibutuhkan.`}
                confirmLabel="Ya, Hapus Permanen"
                variant="danger"
            />
        </AdminLayout>
    );
}
