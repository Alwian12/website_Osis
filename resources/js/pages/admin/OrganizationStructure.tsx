import React, { useMemo, useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, Pencil, Trash2, Users, Camera, Search } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import {
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    FieldError,
    Input,
    Label,
    Modal,
    Select,
    Textarea,
} from '@/components/ui/primitives';
import { SharedPageProps } from '@/types';
import { hasPermission } from '@/lib/permissions';
import { storageUrl } from '@/lib/utils';

interface Period {
    id: number;
    name: string;
    theme?: string | null;
    is_current: boolean;
}

interface Division {
    id: number;
    name: string;
    description?: string | null;
}

interface Officer {
    id: number;
    period_id: number;
    division_id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    photo?: string | null;
    responsibilities?: string | null;
    sort_order: number;
    is_public: boolean;
    division?: { id: number; name: string } | null;
}

export default function AdminOrganizationStructure({
    periods,
    selectedPeriodId,
    divisions,
    officers,
}: {
    periods: Period[];
    selectedPeriodId?: number | null;
    divisions: Division[];
    officers: Officer[];
}) {
    const { props } = usePage<SharedPageProps>();
    const canManage = hasPermission(props.auth?.admin, 'organization.manage');

    const [officerModal, setOfficerModal] = useState(false);
    const [divisionModal, setDivisionModal] = useState(false);
    const [periodModal, setPeriodModal] = useState(false);
    const [editing, setEditing] = useState<Officer | null>(null);
    const [deleting, setDeleting] = useState<Officer | null>(null);
    const [divisionFilter, setDivisionFilter] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [uploadingId, setUploadingId] = useState<number | null>(null);
    const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
    const quickPhotoTargetRef = useRef<Officer | null>(null);

    const filteredOfficers = useMemo(() => {
        return officers.filter((o) => {
            if (divisionFilter && String(o.division_id) !== divisionFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                return (
                    o.full_name.toLowerCase().includes(q) ||
                    o.position_title.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [officers, divisionFilter, searchQuery]);

    const triggerQuickPhoto = (o: Officer) => {
        quickPhotoTargetRef.current = o;
        if (quickPhotoInputRef.current) {
            quickPhotoInputRef.current.value = '';
            quickPhotoInputRef.current.click();
        }
    };

    const handleQuickPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        const target = quickPhotoTargetRef.current;
        if (!file || !target) return;

        setUploadingId(target.id);
        router.post(
            `/admin/struktur-pengurus/pengurus/${target.id}`,
            {
                period_id: target.period_id,
                division_id: target.division_id,
                full_name: target.full_name,
                position_title: target.position_title,
                class_name: target.class_name || '',
                responsibilities: target.responsibilities || '',
                sort_order: target.sort_order,
                is_public: target.is_public ? 1 : 0,
                photo: file,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => setUploadingId(null),
            }
        );
    };

    const officerForm = useForm<{
        period_id: number | string;
        division_id: number | string;
        full_name: string;
        position_title: string;
        class_name: string;
        responsibilities: string;
        sort_order: number;
        is_public: boolean;
        photo: File | null;
    }>({
        period_id: selectedPeriodId || periods[0]?.id || '',
        division_id: divisions[0]?.id || '',
        full_name: '',
        position_title: '',
        class_name: '',
        responsibilities: '',
        sort_order: 0,
        is_public: true,
        photo: null,
    });

    const divForm = useForm({ name: '', description: '' });
    const periodForm = useForm({
        name: '',
        theme: '',
        start_year: 2027,
        end_year: 2028,
        is_current: false,
    });

    const openCreateOfficer = () => {
        setEditing(null);
        officerForm.reset();
        officerForm.setData({
            period_id: selectedPeriodId || periods[0]?.id || '',
            division_id: divisions[0]?.id || '',
            full_name: '',
            position_title: '',
            class_name: '',
            responsibilities: '',
            sort_order: officers.length + 1,
            is_public: true,
            photo: null,
        });
        setOfficerModal(true);
    };

    const openEditOfficer = (o: Officer) => {
        setEditing(o);
        officerForm.setData({
            period_id: o.period_id,
            division_id: o.division_id,
            full_name: o.full_name,
            position_title: o.position_title,
            class_name: o.class_name || '',
            responsibilities: o.responsibilities || '',
            sort_order: o.sort_order,
            is_public: o.is_public,
            photo: null,
        });
        setOfficerModal(true);
    };

    const submitOfficer = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing
            ? `/admin/struktur-pengurus/pengurus/${editing.id}`
            : '/admin/struktur-pengurus/pengurus';
        officerForm.post(url, {
            forceFormData: true,
            onSuccess: () => setOfficerModal(false),
        });
    };

    return (
        <AdminLayout
            title="Struktur Kepengurusan OSIS"
            breadcrumb="Struktur Pengurus"
            actions={
                canManage ? (
                    <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => setPeriodModal(true)}>
                            + Periode
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setDivisionModal(true)}>
                            + Bidang/Divisi
                        </Button>
                        <Button size="sm" onClick={openCreateOfficer}>
                            <Plus className="h-4 w-4" /> Tambah Pengurus
                        </Button>
                    </div>
                ) : undefined
            }
        >
            <Head title="Struktur Pengurus" />

            <input
                ref={quickPhotoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleQuickPhotoChange}
            />

            <div className="mb-6 flex flex-wrap items-center gap-3">
                <Select
                    value={selectedPeriodId || ''}
                    onChange={(e) =>
                        router.get('/admin/struktur-pengurus', { period_id: e.target.value }, { preserveState: true })
                    }
                    className="w-48"
                >
                    {periods.map((p) => (
                        <option key={p.id} value={p.id}>
                            Periode {p.name} {p.is_current ? '(Aktif)' : ''}
                        </option>
                    ))}
                </Select>
                <Select
                    value={divisionFilter}
                    onChange={(e) => setDivisionFilter(e.target.value)}
                    className="w-64"
                >
                    <option value="">Semua Bidang ({officers.length})</option>
                    {divisions.map((d) => (
                        <option key={d.id} value={d.id}>
                            {d.name}
                        </option>
                    ))}
                </Select>
                <div className="relative min-w-[200px] flex-1 max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#718096]" />
                    <Input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama pengurus..."
                        className="pl-9"
                    />
                </div>
            </div>

            {filteredOfficers.length === 0 ? (
                <EmptyState
                    title="Belum ada pengurus yang cocok"
                    description="Ubah filter bidang/pencarian atau tambahkan pengurus baru untuk ditampilkan di halaman Struktur Organisasi."
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredOfficers.map((o) => {
                        const photo = storageUrl(o.photo);
                        return (
                            <Card key={o.id} className="flex flex-col justify-between p-5">
                                <div className="flex items-start gap-3.5">
                                    {photo ? (
                                        <img
                                            src={photo}
                                            alt={o.full_name}
                                            className="h-14 w-12 shrink-0 rounded-xl object-cover object-top"
                                        />
                                    ) : (
                                        <div className="flex h-14 w-12 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                                            <Users className="h-5 w-5" />
                                        </div>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold text-[#26354B]">{o.full_name}</p>
                                        <p className="text-xs font-semibold text-sage-700">{o.position_title}</p>
                                        <p className="mt-0.5 text-[11px] text-[#718096]">
                                            {o.division?.name} {o.class_name ? `• ${o.class_name}` : ''}
                                        </p>
                                    </div>
                                </div>

                                {o.responsibilities && (
                                    <p className="mt-3 line-clamp-2 text-xs text-[#34465B]">{o.responsibilities}</p>
                                )}

                                <div className="mt-4 flex items-center justify-between border-t border-[#DCE3EA] pt-3">
                                    <span className="text-[11px] font-medium text-[#718096]">
                                        Urutan #{o.sort_order} • {photo ? 'Ada Foto' : 'Belum Ada Foto'}
                                    </span>
                                    {canManage && (
                                        <div className="flex gap-1">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => triggerQuickPhoto(o)}
                                                disabled={uploadingId === o.id}
                                                title="Upload Foto Cepat"
                                            >
                                                <Camera className="h-3.5 w-3.5" />
                                                {uploadingId === o.id ? '...' : 'Foto'}
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => openEditOfficer(o)}>
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="text-rose-600 hover:bg-rose-50"
                                                onClick={() => setDeleting(o)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Officer Modal */}
            <Modal
                open={officerModal}
                onClose={() => setOfficerModal(false)}
                title={editing ? 'Edit Data Pengurus' : 'Tambah Pengurus OSIS'}
            >
                <form onSubmit={submitOfficer} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Periode</Label>
                            <Select
                                value={officerForm.data.period_id}
                                onChange={(e) => officerForm.setData('period_id', e.target.value)}
                                required
                            >
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div>
                            <Label>Bidang / Divisi</Label>
                            <Select
                                value={officerForm.data.division_id}
                                onChange={(e) => officerForm.setData('division_id', e.target.value)}
                                required
                            >
                                {divisions.map((d) => (
                                    <option key={d.id} value={d.id}>
                                        {d.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Lengkap</Label>
                            <Input
                                value={officerForm.data.full_name}
                                onChange={(e) => officerForm.setData('full_name', e.target.value)}
                                required
                            />
                            <FieldError message={officerForm.errors.full_name} />
                        </div>
                        <div>
                            <Label>Jabatan</Label>
                            <Input
                                value={officerForm.data.position_title}
                                onChange={(e) => officerForm.setData('position_title', e.target.value)}
                                placeholder="Ketua OSIS / Sekretaris / Anggota"
                                required
                            />
                            <FieldError message={officerForm.errors.position_title} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Kelas</Label>
                            <Input
                                value={officerForm.data.class_name}
                                onChange={(e) => officerForm.setData('class_name', e.target.value)}
                                placeholder="XI RPL 1"
                            />
                        </div>
                        <div>
                            <Label>Urutan Tampil</Label>
                            <Input
                                type="number"
                                min={0}
                                value={officerForm.data.sort_order}
                                onChange={(e) => officerForm.setData('sort_order', Number(e.target.value))}
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Deskripsi Tanggung Jawab</Label>
                        <Textarea
                            value={officerForm.data.responsibilities}
                            onChange={(e) => officerForm.setData('responsibilities', e.target.value)}
                        />
                    </div>

                    <div>
                        <Label>Foto Profil (Opsional, maks. 25 MB)</Label>
                        <Input
                            type="file"
                            accept="image/*"
                            onChange={(e) => officerForm.setData('photo', e.target.files?.[0] || null)}
                        />
                        <FieldError message={officerForm.errors.photo} />
                    </div>

                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={officerForm.data.is_public}
                            onChange={(e) => officerForm.setData('is_public', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                        />
                        Tampilkan di halaman Struktur Organisasi Publik
                    </label>

                    <div className="flex justify-end gap-2 border-t border-[#DCE3EA] pt-4">
                        <Button variant="outline" onClick={() => setOfficerModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={officerForm.processing}>
                            Simpan
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Division Modal */}
            <Modal open={divisionModal} onClose={() => setDivisionModal(false)} title="Tambah Bidang / Seksi Bidang">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        divForm.post('/admin/struktur-pengurus/divisi', {
                            onSuccess: () => {
                                divForm.reset();
                                setDivisionModal(false);
                            },
                        });
                    }}
                    className="space-y-4"
                >
                    <div>
                        <Label>Nama Bidang / Sekbid</Label>
                        <Input
                            value={divForm.data.name}
                            onChange={(e) => divForm.setData('name', e.target.value)}
                            placeholder="Sekbid 6 — Kewirausahaan"
                            required
                        />
                    </div>
                    <div>
                        <Label>Deskripsi</Label>
                        <Textarea
                            value={divForm.data.description}
                            onChange={(e) => divForm.setData('description', e.target.value)}
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setDivisionModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit">Simpan</Button>
                    </div>
                </form>
            </Modal>

            {/* Period Modal */}
            <Modal open={periodModal} onClose={() => setPeriodModal(false)} title="Tambah Periode Kepengurusan">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        periodForm.post('/admin/struktur-pengurus/periode', {
                            onSuccess: () => {
                                periodForm.reset();
                                setPeriodModal(false);
                            },
                        });
                    }}
                    className="space-y-4"
                >
                    <div>
                        <Label>Nama Periode</Label>
                        <Input
                            value={periodForm.data.name}
                            onChange={(e) => periodForm.setData('name', e.target.value)}
                            placeholder="2027/2028"
                            required
                        />
                    </div>
                    <div>
                        <Label>Nama Kabinet / Tema</Label>
                        <Input
                            value={periodForm.data.theme}
                            onChange={(e) => periodForm.setData('theme', e.target.value)}
                            placeholder="Kabinet Inovasi Vokasi"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label>Tahun Mulai</Label>
                            <Input
                                type="number"
                                value={periodForm.data.start_year}
                                onChange={(e) => periodForm.setData('start_year', Number(e.target.value))}
                            />
                        </div>
                        <div>
                            <Label>Tahun Selesai</Label>
                            <Input
                                type="number"
                                value={periodForm.data.end_year}
                                onChange={(e) => periodForm.setData('end_year', Number(e.target.value))}
                            />
                        </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={periodForm.data.is_current}
                            onChange={(e) => periodForm.setData('is_current', e.target.checked)}
                            className="h-4 w-4 rounded border-[#C9D3DE] text-sage-600"
                        />
                        Jadikan periode kepengurusan aktif saat ini
                    </label>
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setPeriodModal(false)}>
                            Batal
                        </Button>
                        <Button type="submit">Simpan</Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`/admin/struktur-pengurus/pengurus/${deleting.id}`, {
                        onFinish: () => setDeleting(null),
                    });
                }}
                title="Hapus Pengurus?"
                description={`Data pengurus "${deleting?.full_name}" akan dihapus dari struktur organisasi.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

