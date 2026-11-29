import { AdminUser } from '@/types';

export function hasPermission(admin: AdminUser | null | undefined, perm: string): boolean {
    if (!admin) return false;
    if (admin.is_super_admin || admin.role === 'super_admin') return true;
    const perms = admin.permissions || [];
    return perms.includes('*') || perms.includes(perm);
}

export function canManageSecretariat(admin: AdminUser | null | undefined): boolean {
    return hasPermission(admin, 'secretariat.manage');
}

