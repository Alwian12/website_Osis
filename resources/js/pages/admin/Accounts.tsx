import React, { useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Search, ShieldCheck, Power, RotateCcw } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import {
    Button,
    Card,
    EmptyState,
    FieldError,
    Input,
    Label,
    Modal,
    Pagination,
    Select,
} from '@/components/ui/primitives';
import { AdminUser, Paginated, SharedPageProps } from '@/types';
import { hasPermission } from '@/lib/permissions';
import { formatDateTime } from '@/lib/utils';

interface AccountRow extends AdminUser {
    division_id?: number | null;
    division?: { id: number; name: string } | null;
    last_login_at?: string | null;
}

export default function AdminAccounts({
    accounts,
    divisions,
    roles,
    rolesOverview,
    filters,
}: {
    accounts: Paginated<AccountRow>;
    divisions: Array<{ id: number; name: string }>;
    roles: Record<string, string>;
    rolesOverview: Array<{ name: string; label: string; permissions_count: number }>;
    filters: { search?: string; role?: string; status?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = hasPermission(props.auth?.admin, 'accounts.manage');

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<AccountRow | null>(null);

    const form = useForm({
        name: '',
        email: '',
        password: '',
        new_password: '',
        role: 'anggota_bidang',
        position_title: '',
        division_id: '' as string | number,
        is_active: true,
    });

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/admin/akun', { search, role: roleFilter }, { preserveState: true, replace: true });
    };

    const resetFilter = () => {
        setSearch('');
        setRoleFilter('');
        router.get('/admin/akun', {}, { preserveState: true, replace: true });
    };

    const openCreate = () => {
        setEditing(null);
        form.reset();
        form.clearErrors();
        setModalOpen(true);
    };

    const openEdit = (acc: AccountRow) => {
        setEditing(acc);
        form.setData({
            name: acc.name,
            email: acc.email,
            password: '',
            new_password: '',
            role: acc.role,
            position_title: acc.position_title || '',
            division_id: acc.division_id || '',
            is_active: Boolean(acc.is_active),
        });
        form.clearErrors();
        setModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            form.put(`/admin/akun/${editing.id}`, { onSuccess: () => setModalOpen(false) });
        } else {
            form.post('/admin/akun', { onSuccess: () => setModalOpen(false) });
        }
    };

    return (
        <AdminLayout
            title="Manajemen Akun & Role Pengurus"
            breadcrumb="Akun & Role"
            actions={
                canManage ? (
                    <Button onClick={openCreate}>
                        <Plus className="h-4 w-4" /> Buat Akun Pengurus
                    </Button>
                ) : undefined
            }
        >
            <Head title="Manajemen Akun & Role" />

            {/* Roles Overview Strip */}
            <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {rolesOverview.map((r) => (
                    <div key={r.name} className="rounded-xl border border-[#CFD8E2] bg-white px-3.5 py-2.5">
                        <p className="truncate text-xs font-bold text-[#26354B]">{r.label}</p>
                        <p className="mt-0.5 text-[11px] text-sage-700">{r.permissions_count} izin akses</p>
                    </div>
                ))}
            </div>

            <Card className="mb-6 p-4">
                <form onSubmit={applyFilter} className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#718096]" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, email, atau jabatan pengurus..."
                            className="pl-10"
                        />
                    </div>
                    <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="sm:w-52">
                        <option value="">Semua Role</option>
                        {Object.entries(roles).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </Select>
                    <Button type="submit" variant="outline">
                        Filter
                    </Button>
                    {(filters.search || filters.role) && (
                        <Button variant="ghost" onClick={resetFilter}>
                            <RotateCcw className="h-4 w-4" />
                        </Button>
                    )}
                </form>
            </Card>

            {accounts.data.length === 0 ? (
                <EmptyState title="Belum ada akun ditemukan" description="Buat akun individual untuk setiap pengurus OSIS." />
            ) : (
                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-[#DCE3EA] bg-[#E7ECF1] text-xs font-semibold uppercase text-[#718096]">
                                <tr>
                                    <th className="px-5 py-3.5">Pengurus</th>
                                    <th className="px-5 py-3.5">Role & Bidang</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5">Login Terakhir</th>
                                    {canManage && <th className="px-5 py-3.5 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#DCE3EA]">
                                {accounts.data.map((acc) => (
                                    <tr key={acc.id} className="hover:bg-[#F7F8FA]">
                                        <td className="px-5 py-3.5">
                                            <p className="font-semibold text-[#26354B]">{acc.name}</p>
                                            <p className="text-xs text-[#718096]">{acc.email}</p>
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2.5 py-0.5 text-xs font-semibold text-sage-800">
                                                <ShieldCheck className="h-3 w-3" />
                                                {roles[acc.role] || acc.role}
                                            </span>
                                            {acc.division && (
                                                <p className="mt-0.5 text-[11px] text-[#718096]">{acc.division.name}</p>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            {acc.is_active ? (
                                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                    Aktif
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-xs text-[#718096]">
                                            {acc.last_login_at ? formatDateTime(acc.last_login_at) : 'Belum pernah'}
                                        </td>
                                        {canManage && (
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="inline-flex gap-1">
                                                    <Button size="sm" variant="outline" onClick={() => openEdit(acc)}>
                                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className={acc.is_active ? 'text-rose-600 hover:bg-rose-50' : 'text-emerald-700 hover:bg-emerald-50'}
                                                        onClick={() => router.patch(`/admin/akun/${acc.id}/toggle`)}
                                                        title={acc.is_active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                                                    >
                                                        <Power className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            <Pagination links={accounts.links} />

            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Akun Pengurus' : 'Buat Akun Pengurus Individual'}
                description="Setiap pengurus memiliki akun sendiri dengan hak akses sesuai jabatan."
            >
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Lengkap</Label>
                            <Input
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.name} />
                        </div>
                        <div>
                            <Label>Email Login</Label>
                            <Input
                                type="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                required
                            />
                            <FieldError message={form.errors.email} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Role Hak Akses</Label>
                            <Select
                                value={form.data.role}
                                onChange={(e) => form.setData('role', e.target.value)}
                            >
                                {Object.entries(roles).map(([key, label]) => (
                                    <option key={key} value={key}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                            <FieldError message={form.errors.role} />
                        </div>
                        <div>
                            <Label>Bidang / Divisi (Opsional)</Label>
                            <Select
                                value={form.data.division_id}
                                onChange={(e) => form.setData('division_id', e.target.value)}
                            >
                                <option value="">Tidak spesifik</option>
                                {divisions.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Nama Jabatan</Label>
                        <Input
                            value={form.data.position_title}
                            onChange={(e) => form.setData('position_title', e.target.value)}
                            placeholder="Contoh: Ketua Sekbid 4 (Olahraga)"
                        />
                    </div>

                    {editing ? (
                        <div>
                            <Label>Reset Password Baru (Kosongkan jika tidak diubah)</Label>
                            <Input
                                type="password"
                                value={form.data.new_password}
                                onChange={(e) => form.setData('new_password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                            />
                            <FieldError message={form.errors.new_password} />
                        </div>
                    ) : (
                        <div>
                            <Label>Password Awal</Label>
                            <Input
                                type="password"
                                value={form.data.password}
                                onChange={(e) => form.setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                required
                            />
                            <FieldError message={form.errors.password} />
                        </div>
                    )}

                    <label className="flex items-center gap-2 text-sm text-[#34465B]">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                        />
                        Akun aktif (dapat login ke dashboard)
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {editing ? 'Simpan Perubahan' : 'Buat Akun'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </AdminLayout>
    );
}

