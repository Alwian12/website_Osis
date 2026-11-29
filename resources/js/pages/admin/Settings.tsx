import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Camera, ExternalLink, Sparkles, User } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Button, Card, Input, Label, Textarea } from '@/components/ui/primitives';
import { AdminUser } from '@/types';
import { storageUrl } from '@/lib/utils';

interface OwnOfficerProfile {
    id: number;
    full_name: string;
    position_title: string;
    division_name?: string | null;
    class_name?: string | null;
    hobby?: string | null;
    responsibilities?: string | null;
    photo?: string | null;
}

export default function AdminSettings({
    admin,
    officerProfile,
}: {
    admin: AdminUser;
    officerProfile?: OwnOfficerProfile | null;
}) {
    const [photoPreview, setPhotoPreview] = useState<string | null>(storageUrl(officerProfile?.photo));

    const publicProfileForm = useForm<{
        class_name: string;
        hobby: string;
        responsibilities: string;
        photo: File | null;
    }>({
        class_name: officerProfile?.class_name || '',
        hobby: officerProfile?.hobby || '',
        responsibilities: officerProfile?.responsibilities || '',
        photo: null,
    });

    const profileForm = useForm({
        name: admin.name,
        email: admin.email,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        publicProfileForm.setData('photo', file);
        if (file) {
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const submitPublicProfile = (e: React.FormEvent) => {
        e.preventDefault();
        publicProfileForm.post('/admin/pengaturan/profil-struktur', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const submitProfile = (e: React.FormEvent) => {
        e.preventDefault();
        profileForm.put('/admin/pengaturan/profil');
    };

    const submitPassword = (e: React.FormEvent) => {
        e.preventDefault();
        passwordForm.put('/admin/pengaturan/password', {
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AdminLayout title="Pengaturan Akun" breadcrumb="Pengaturan">
            <Head title="Pengaturan Akun" />

            <div className="max-w-4xl space-y-6">
                {/* Profil Publik Saya di Halaman Struktur Organisasi */}
                {officerProfile && (
                    <Card className="overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#0F172A] px-6 py-4 text-white">
                            <div>
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                    <Sparkles className="h-3.5 w-3.5" /> Tampil di Halaman Publik
                                </span>
                                <h2 className="mt-0.5 text-base font-bold text-white">
                                    Profil Saya di Struktur Organisasi OSIS
                                </h2>
                            </div>
                            <Link
                                href="/struktur"
                                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                            >
                                Lihat di /struktur <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                        </div>

                        <form onSubmit={submitPublicProfile} className="p-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                                <div className="flex flex-col items-center md:col-span-4">
                                    <div className="relative aspect-[3/4] w-44 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-sm">
                                        {photoPreview ? (
                                            <img
                                                src={photoPreview}
                                                alt={officerProfile.full_name}
                                                className="h-full w-full object-cover object-top"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-slate-300">
                                                <User className="h-12 w-12 opacity-60" />
                                                <p className="mt-2 text-xs">Belum ada foto potret</p>
                                            </div>
                                        )}
                                    </div>
                                    <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                                        <Camera className="h-3.5 w-3.5 text-blue-600" />
                                        Pilih Foto Potret
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={handlePhotoSelect}
                                        />
                                    </label>
                                    <p className="mt-1.5 text-center text-[11px] text-slate-500">
                                        JPG/PNG/WebP • Maks. 25 MB
                                    </p>
                                    {publicProfileForm.errors.photo && (
                                        <p className="mt-1 text-center text-xs text-rose-600">
                                            {publicProfileForm.errors.photo}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-4 md:col-span-8">
                                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                                        <p className="text-xs font-bold text-slate-900">{officerProfile.full_name}</p>
                                        <p className="text-xs font-semibold text-blue-700">
                                            {officerProfile.position_title}
                                            {officerProfile.division_name ? ` • ${officerProfile.division_name}` : ''}
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <Label>Kelas / Jurusan</Label>
                                            <Input
                                                value={publicProfileForm.data.class_name}
                                                onChange={(e) => publicProfileForm.setData('class_name', e.target.value)}
                                                placeholder="Contoh: XI RPL 1"
                                            />
                                            {publicProfileForm.errors.class_name && (
                                                <p className="mt-1 text-xs text-rose-600">
                                                    {publicProfileForm.errors.class_name}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <Label>Hobi</Label>
                                            <Input
                                                value={publicProfileForm.data.hobby}
                                                onChange={(e) => publicProfileForm.setData('hobby', e.target.value)}
                                                placeholder="Contoh: Fotografi, Futsal, Desain Grafis"
                                            />
                                            {publicProfileForm.errors.hobby && (
                                                <p className="mt-1 text-xs text-rose-600">
                                                    {publicProfileForm.errors.hobby}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <Label>Visi, Moto Pribadi &amp; Peran di OSIS</Label>
                                        <Textarea
                                            rows={4}
                                            value={publicProfileForm.data.responsibilities}
                                            onChange={(e) =>
                                                publicProfileForm.setData('responsibilities', e.target.value)
                                            }
                                            placeholder="Tulis visi, moto, atau peran kamu di OSIS. Teks ini akan muncul saat kartu kamu diklik di halaman Struktur Organisasi!"
                                        />
                                        {publicProfileForm.errors.responsibilities && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                {publicProfileForm.errors.responsibilities}
                                            </p>
                                        )}
                                    </div>

                                    <Button type="submit" disabled={publicProfileForm.processing}>
                                        {publicProfileForm.processing
                                            ? 'Menyimpan...'
                                            : 'Simpan ke Struktur Publik'}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </Card>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card className="p-6">
                        <h2 className="text-base font-bold text-slate-900">Informasi Akun Login</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Peran akun: <strong className="uppercase text-blue-700">{admin.role}</strong>
                        </p>
                        <form onSubmit={submitProfile} className="mt-5 space-y-4">
                            <div>
                                <Label>Nama Lengkap</Label>
                                <Input
                                    value={profileForm.data.name}
                                    onChange={(e) => profileForm.setData('name', e.target.value)}
                                    required
                                />
                                {profileForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-600">{profileForm.errors.name}</p>
                                )}
                            </div>
                            <div>
                                <Label>Email Login</Label>
                                <Input
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    required
                                />
                                {profileForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-600">{profileForm.errors.email}</p>
                                )}
                            </div>
                            <Button type="submit" disabled={profileForm.processing}>
                                Simpan Akun
                            </Button>
                        </form>
                    </Card>

                    <Card className="p-6">
                        <h2 className="text-base font-bold text-slate-900">Keamanan &amp; Ganti Password</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                        </p>
                        <form onSubmit={submitPassword} className="mt-5 space-y-4">
                            <div>
                                <Label>Password Saat Ini</Label>
                                <Input
                                    type="password"
                                    value={passwordForm.data.current_password}
                                    onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                    required
                                />
                                {passwordForm.errors.current_password && (
                                    <p className="mt-1 text-xs text-rose-600">
                                        {passwordForm.errors.current_password}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Password Baru</Label>
                                <Input
                                    type="password"
                                    value={passwordForm.data.password}
                                    onChange={(e) => passwordForm.setData('password', e.target.value)}
                                    required
                                />
                                {passwordForm.errors.password && (
                                    <p className="mt-1 text-xs text-rose-600">{passwordForm.errors.password}</p>
                                )}
                            </div>
                            <div>
                                <Label>Konfirmasi Password Baru</Label>
                                <Input
                                    type="password"
                                    value={passwordForm.data.password_confirmation}
                                    onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                    required
                                />
                            </div>
                            <Button type="submit" disabled={passwordForm.processing}>
                                Perbarui Password
                            </Button>
                        </form>
                    </Card>
                </div>
            </div>
        </AdminLayout>
    );
}
