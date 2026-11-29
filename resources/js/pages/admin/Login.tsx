import React from 'react';
import { useForm } from '@inertiajs/react';
import { Lock, User } from 'lucide-react';
import AuthLayout from '@/layouts/AuthLayout';
import { Button, Input, Label } from '@/components/ui/primitives';

export default function AdminLogin() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <AuthLayout
            title="Login Portal Internal"
            subtitle="Satu pintu masuk untuk Pengurus OSIS, Pembina OSIS, Guru BK, dan Admin"
            badge="Portal Internal Sekolah"
        >
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="email">Nama Lengkap</Label>
                    <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            id="email"
                            type="text"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="Masukkan nama lengkap"
                            className="pl-10"
                            required
                            autoFocus
                        />
                    </div>
                    {errors.email && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.email}</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <Input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="••••••••"
                            className="pl-10"
                            required
                        />
                    </div>
                    {errors.password && (
                        <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.password}</p>
                    )}
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    Ingat sesi saya di perangkat ini
                </label>

                <Button type="submit" className="w-full" size="lg" disabled={processing}>
                    {processing ? 'Memverifikasi...' : 'Masuk ke Portal Saya'}
                </Button>
            </form>
        </AuthLayout>
    );
}
