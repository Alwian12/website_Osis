import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, User } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { canManageSecretariat } from '@/lib/permissions';
import { Button, Card, Label, Select, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/StatusBadge';
import { ParticipantItem, RegistrationReportItem, SharedPageProps } from '@/types';
import { formatDateTime, REPORT_TYPE_LABELS } from '@/lib/utils';

export default function AdminReportDetail({
    report,
    relatedParticipants,
}: {
    report: RegistrationReportItem;
    relatedParticipants: ParticipantItem[];
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = canManageSecretariat(props.auth?.admin);
    const form = useForm({
        status: report.status,
        note: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.patch(`/admin/laporan-kesalahan/${report.id}/status`, {
            onSuccess: () => form.setData('note', ''),
        });
    };

    return (
        <AdminLayout
            title={`Detail Laporan ${report.report_number}`}
            breadcrumb="Detail Laporan"
            actions={
                <Link
                    href="/admin/laporan-kesalahan"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C9D3DE] bg-white px-3 text-xs font-semibold text-[#26354B] hover:bg-[#E7ECF1]"
                >
                    <ArrowLeft className="h-3.5 w-3.5" /> Kembali
                </Link>
            }
        >
            <Head title={`Laporan ${report.report_number}`} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                    <Card className="p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3EA] pb-4">
                            <div>
                                <span className="font-mono text-xs font-bold text-sage-700">
                                    {report.report_number}
                                </span>
                                <h2 className="mt-1 text-lg font-bold text-[#26354B]">
                                    {REPORT_TYPE_LABELS[report.report_type] || report.report_type}
                                </h2>
                            </div>
                            <StatusBadge status={report.status} />
                        </div>

                        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-xs font-semibold text-[#718096]">Pelapor</dt>
                                <dd className="mt-0.5 font-medium text-[#26354B]">
                                    {report.reporter_name} ({report.reporter_class})
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold text-[#718096]">Peserta / Tim Dilaporkan</dt>
                                <dd className="mt-0.5 font-medium text-[#26354B]">
                                    {report.participant_reference || '-'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold text-[#718096]">Cabang Lomba</dt>
                                <dd className="mt-0.5 font-medium text-[#26354B]">
                                    {report.competition?.name || 'Umum'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold text-[#718096]">Kontak Opsional (Internal)</dt>
                                <dd className="mt-0.5 font-medium text-[#26354B]">{report.contact_info || '-'}</dd>
                            </div>
                        </dl>

                        <div className="mt-5 rounded-xl bg-[#E7ECF1] p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#718096]">
                                Keterangan Laporan
                            </p>
                            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#26354B]">
                                {report.description}
                            </p>
                        </div>
                    </Card>

                    {/* Related Participants */}
                    <Card className="p-6">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-[#26354B]">Data Peserta Terkait di Database</h3>
                            <Link href="/admin/peserta" className="text-xs font-semibold text-sage-700 hover:underline">
                                Buka Manajemen Peserta
                            </Link>
                        </div>
                        {relatedParticipants.length === 0 ? (
                            <p className="text-xs text-[#718096]">
                                Tidak ditemukan data peserta yang cocok pada cabang lomba ini.
                            </p>
                        ) : (
                            <div className="divide-y divide-[#DCE3EA]">
                                {relatedParticipants.map((p) => (
                                    <div key={p.id} className="flex items-center justify-between py-2.5 text-sm">
                                        <div>
                                            <p className="font-semibold text-[#26354B]">
                                                {p.full_name} <span className="font-normal text-[#718096]">({p.class})</span>
                                            </p>
                                            <p className="font-mono text-[11px] text-[#718096]">
                                                {p.registration_number}
                                            </p>
                                        </div>
                                        <StatusBadge status={p.verification_status} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>

                {/* Right: Action Form (Sekretaris Only) + History */}
                <div className="space-y-6 lg:col-span-5">
                    {canManage ? (
                        <Card className="p-6">
                            <h3 className="text-sm font-bold text-[#26354B]">Tindak Lanjut & Catatan Penyelesaian</h3>
                            <form onSubmit={submit} className="mt-4 space-y-4">
                                <div>
                                    <Label>Status Laporan</Label>
                                    <Select
                                        value={form.data.status}
                                        onChange={(e) =>
                                            form.setData('status', e.target.value as RegistrationReportItem['status'])
                                        }
                                    >
                                        <option value="new">Baru</option>
                                        <option value="under_review">Sedang Diperiksa</option>
                                        <option value="awaiting_info">Menunggu Informasi Tambahan</option>
                                        <option value="resolved">Selesai</option>
                                        <option value="rejected">Ditolak</option>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Catatan Penanganan</Label>
                                    <Textarea
                                        value={form.data.note}
                                        onChange={(e) => form.setData('note', e.target.value)}
                                        placeholder="Tuliskan tindakan perbaikan yang telah dilakukan..."
                                        required
                                    />
                                    {form.errors.note && <p className="mt-1 text-xs text-rose-600">{form.errors.note}</p>}
                                </div>
                                <Button type="submit" className="w-full" disabled={form.processing}>
                                    <CheckCircle2 className="h-4 w-4" /> Simpan Tindak Lanjut
                                </Button>
                            </form>
                        </Card>
                    ) : (
                        <Card className="border-sky-200 bg-sky-50/60 p-5 text-xs text-sky-900">
                            <p className="font-bold">Mode Pengawasan Ketua OSIS</p>
                            <p className="mt-1 leading-relaxed">
                                Perubahan status dan tindak lanjut laporan kesalahan data dilakukan oleh Sekretaris OSIS.
                            </p>
                        </Card>
                    )}

                    <Card className="p-6">
                        <h3 className="mb-4 text-sm font-bold text-[#26354B]">Riwayat Penanganan</h3>
                        {!report.updates || report.updates.length === 0 ? (
                            <p className="text-xs text-[#718096]">Belum ada riwayat penanganan.</p>
                        ) : (
                            <div className="space-y-3">
                                {report.updates.map((u) => (
                                    <div key={u.id} className="rounded-xl border border-[#DCE3EA] bg-[#F7F8FA] p-3.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#26354B]">
                                                <User className="h-3.5 w-3.5 text-sage-600" />
                                                {u.admin?.name || 'Admin'}
                                            </span>
                                            <StatusBadge status={u.status} />
                                        </div>
                                        <p className="mt-2 text-xs text-[#34465B]">{u.note}</p>
                                        <p className="mt-1.5 text-[11px] text-[#718096]">
                                            {formatDateTime(u.created_at)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}

