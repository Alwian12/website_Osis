import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search, Shield } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Button, Card, EmptyState, Input, Pagination, Select } from '@/components/ui/primitives';
import { ActivityLogItem, Paginated } from '@/types';
import { formatDateTime } from '@/lib/utils';

export default function AdminActivityLogs({
    logs,
    admins,
    filters,
}: {
    logs: Paginated<ActivityLogItem>;
    admins: Array<{ id: number; name: string; role: string }>;
    filters: { search?: string; admin_id?: string; activity_type?: string };
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [adminId, setAdminId] = useState(filters.admin_id || '');
    const [activityType, setActivityType] = useState(filters.activity_type || '');

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/activity-log',
            { search, admin_id: adminId, activity_type: activityType },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AdminLayout title="Activity Log" breadcrumb="Activity Log">
            <Head title="Activity Log" />

            <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-[#CFD8E2] bg-white px-4 py-3 text-xs text-[#34465B]">
                <Shield className="h-4 w-4 text-sage-600" />
                Catatan aktivitas bersifat permanen (read-only) untuk mendukung pengawasan Ketua OSIS dan transparansi administrasi.
            </div>

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="relative sm:col-span-5">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari deskripsi aktivitas..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={adminId} onChange={(e) => setAdminId(e.target.value)} className="sm:col-span-3">
                        <option value="">Semua Admin</option>
                        {admins.map((a) => (
                            <option key={a.id} value={a.id}>
                                {a.name}
                            </option>
                        ))}
                    </Select>
                    <Select value={activityType} onChange={(e) => setActivityType(e.target.value)} className="sm:col-span-2">
                        <option value="">Semua Kategori</option>
                        <option value="event.">Kegiatan</option>
                        <option value="competition.">Cabang Lomba</option>
                        <option value="participant.">Peserta</option>
                        <option value="announcement.">Pengumuman</option>
                        <option value="report.">Laporan</option>
                        <option value="auth.">Autentikasi</option>
                    </Select>
                    <Button type="submit" variant="outline" className="sm:col-span-2">
                        Filter
                    </Button>
                </form>
            </Card>

            {logs.data.length === 0 ? (
                <EmptyState title="Belum ada log aktivitas" description="Setiap perubahan data oleh admin akan tercatat otomatis." />
            ) : (
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                <tr>
                                    <th className="px-5 py-3.5">Waktu</th>
                                    <th className="px-5 py-3.5">Admin</th>
                                    <th className="px-5 py-3.5">Jenis</th>
                                    <th className="px-5 py-3.5">Keterangan Perubahan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {logs.data.map((log) => (
                                    <tr key={log.id} className="hover:bg-[#F7F8FA]">
                                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#718096]">
                                            {formatDateTime(log.created_at)}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs font-semibold text-[#26354B]">
                                            {log.admin?.name || 'Sistem'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="rounded-md bg-sage-50 px-2 py-0.5 font-mono text-[11px] font-medium text-sage-800">
                                                {log.activity_type}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#34465B]">{log.description}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            <Pagination links={logs.links} />
        </AdminLayout>
    );
}

