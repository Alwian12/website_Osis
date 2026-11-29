import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Save } from 'lucide-react';
import AdminLayout from '@/layouts/AdminLayout';
import { Button, Card, FieldError, Input, Label, Textarea } from '@/components/ui/primitives';
import { SharedPageProps } from '@/types';
import { hasPermission } from '@/lib/permissions';

interface OrgProfile {
    school_name: string;
    organization_name: string;
    tagline?: string | null;
    about?: string | null;
    history?: string | null;
    vision?: string | null;
    mission?: string | null;
    objectives?: string | null;
    duties_functions?: string | null;
    ad_art_summary?: string | null;
    address?: string | null;
    email?: string | null;
    phone?: string | null;
    instagram?: string | null;
    youtube?: string | null;
    tiktok?: string | null;
    website?: string | null;
}

export default function AdminOrganizationProfile({ profile }: { profile: OrgProfile }) {
    const { props } = usePage<SharedPageProps>();
    const canManage = hasPermission(props.auth?.admin, 'organization.manage');

    const form = useForm({
        school_name: profile.school_name || 'SMK Negeri 1 Air Putih',
        organization_name: profile.organization_name || 'OSIS SMK Negeri 1 Air Putih',
        tagline: profile.tagline || '',
        about: profile.about || '',
        history: profile.history || '',
        vision: profile.vision || '',
        mission: profile.mission || '',
        objectives: profile.objectives || '',
        duties_functions: profile.duties_functions || '',
        ad_art_summary: profile.ad_art_summary || '',
        address: profile.address || '',
        email: profile.email || '',
        phone: profile.phone || '',
        instagram: profile.instagram || '',
        youtube: profile.youtube || '',
        tiktok: profile.tiktok || '',
        website: profile.website || '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.put('/admin/profil-osis');
    };

    return (
        <AdminLayout title="Profil OSIS, Visi Misi & AD/ART" breadcrumb="Profil OSIS">
            <Head title="Profil OSIS" />

            <form onSubmit={submit} className="space-y-6">
                <Card className="p-6">
                    <h2 className="mb-4 text-sm font-bold text-[#26354B]">Identitas Resmi Organisasi</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nama Sekolah</Label>
                            <Input
                                value={form.data.school_name}
                                onChange={(e) => form.setData('school_name', e.target.value)}
                                disabled={!canManage}
                                required
                            />
                            <FieldError message={form.errors.school_name} />
                        </div>
                        <div>
                            <Label>Nama Organisasi</Label>
                            <Input
                                value={form.data.organization_name}
                                onChange={(e) => form.setData('organization_name', e.target.value)}
                                disabled={!canManage}
                                required
                            />
                            <FieldError message={form.errors.organization_name} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Label>Tagline / Slogan</Label>
                        <Input
                            value={form.data.tagline}
                            onChange={(e) => form.setData('tagline', e.target.value)}
                            disabled={!canManage}
                        />
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Tentang OSIS</Label>
                            <Textarea
                                value={form.data.about}
                                onChange={(e) => form.setData('about', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Sejarah Singkat</Label>
                            <Textarea
                                value={form.data.history}
                                onChange={(e) => form.setData('history', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                    </div>
                </Card>

                <Card className="p-6">
                    <h2 className="mb-4 text-sm font-bold text-[#26354B]">Visi, Misi, Tujuan & Ringkasan AD/ART</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Visi</Label>
                            <Textarea
                                value={form.data.vision}
                                onChange={(e) => form.setData('vision', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Misi</Label>
                            <Textarea
                                value={form.data.mission}
                                onChange={(e) => form.setData('mission', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Tujuan Organisasi</Label>
                            <Textarea
                                value={form.data.objectives}
                                onChange={(e) => form.setData('objectives', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Tugas & Fungsi OSIS</Label>
                            <Textarea
                                value={form.data.duties_functions}
                                onChange={(e) => form.setData('duties_functions', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Label>Ringkasan AD/ART (Tampil di Halaman Profil Publik)</Label>
                        <Textarea
                            className="min-h-[120px]"
                            value={form.data.ad_art_summary}
                            onChange={(e) => form.setData('ad_art_summary', e.target.value)}
                            disabled={!canManage}
                        />
                    </div>
                </Card>

                <Card className="p-6">
                    <h2 className="mb-4 text-sm font-bold text-[#26354B]">Kontak & Media Sosial Resmi</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-3">
                            <Label>Alamat Sekolah</Label>
                            <Input
                                value={form.data.address}
                                onChange={(e) => form.setData('address', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Email OSIS</Label>
                            <Input
                                type="email"
                                value={form.data.email}
                                onChange={(e) => form.setData('email', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Telepon / Kontak</Label>
                            <Input
                                value={form.data.phone}
                                onChange={(e) => form.setData('phone', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Instagram</Label>
                            <Input
                                value={form.data.instagram}
                                onChange={(e) => form.setData('instagram', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>YouTube</Label>
                            <Input
                                value={form.data.youtube}
                                onChange={(e) => form.setData('youtube', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>TikTok</Label>
                            <Input
                                value={form.data.tiktok}
                                onChange={(e) => form.setData('tiktok', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                        <div>
                            <Label>Website Sekolah</Label>
                            <Input
                                value={form.data.website}
                                onChange={(e) => form.setData('website', e.target.value)}
                                disabled={!canManage}
                            />
                        </div>
                    </div>
                </Card>

                {canManage && (
                    <div className="flex justify-end">
                        <Button type="submit" size="lg" disabled={form.processing}>
                            <Save className="h-4 w-4" />
                            {form.processing ? 'Menyimpan...' : 'Simpan Profil OSIS'}
                        </Button>
                    </div>
                )}
            </form>
        </AdminLayout>
    );
}

