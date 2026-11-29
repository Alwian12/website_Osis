<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

class Admin extends Authenticatable
{
    use HasFactory, HasRoles, Notifiable;

    protected $table = 'admins';

    protected string $guard_name = 'web';

    public const ROLES = [
        'super_admin' => 'Super Admin Sistem',
        'ketua' => 'Ketua OSIS',
        'wakil_ketua' => 'Wakil Ketua OSIS',
        'sekretaris' => 'Sekretaris Umum',
        'wakil_sekretaris' => 'Wakil Sekretaris 1 / 2',
        'bendahara' => 'Bendahara Umum',
        'wakil_bendahara' => 'Bendahara 1 / 2',
        'ketua_bidang' => 'Ketua Sekbid',
        'anggota_bidang' => 'Anggota Sekbid',
        'guru_bk' => 'Guru BK',
        'pembina' => 'Pembina OSIS',
    ];

    public const PORTAL_ROLES = [
        'admin' => ['super_admin'],
        'ketua' => ['ketua', 'wakil_ketua', 'super_admin'],
        'sekretaris' => ['sekretaris', 'wakil_sekretaris', 'super_admin'],
        'bendahara' => ['bendahara', 'wakil_bendahara', 'super_admin'],
        'sekbid' => ['ketua_bidang', 'anggota_bidang', 'super_admin'],
        'bk' => ['guru_bk', 'super_admin'],
        'pembina' => ['pembina', 'super_admin'],
    ];

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_active',
        'position_title',
        'division_id',
        'avatar',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
        ];
    }

    public function portalPrefix(): string
    {
        return match ($this->role) {
            'super_admin' => 'admin',
            'ketua', 'wakil_ketua' => 'ketua',
            'sekretaris', 'wakil_sekretaris' => 'sekretaris',
            'bendahara', 'wakil_bendahara' => 'bendahara',
            'ketua_bidang', 'anggota_bidang' => 'sekbid',
            'guru_bk' => 'bk',
            'pembina' => 'pembina',
            default => 'admin',
        };
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin' || $this->hasRole('super_admin');
    }

    public function isKetua(): bool
    {
        return in_array($this->role, ['ketua', 'wakil_ketua'], true);
    }

    public function isSekretaris(): bool
    {
        return in_array($this->role, ['super_admin', 'sekretaris', 'wakil_sekretaris'], true)
            || $this->can('secretariat.manage');
    }

    public function isGuruBk(): bool
    {
        return $this->role === 'guru_bk';
    }

    public function canAccessBullying(): bool
    {
        return $this->isSuperAdmin()
            || in_array($this->role, ['guru_bk', 'pembina'], true)
            || $this->can('bullying.view');
    }

    public function division(): BelongsTo
    {
        return $this->belongsTo(Division::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(ActivityLog::class, 'admin_id');
    }

    public function createdEvents(): HasMany
    {
        return $this->hasMany(Event::class, 'created_by');
    }

    public function reportUpdates(): HasMany
    {
        return $this->hasMany(ReportUpdate::class, 'admin_id');
    }
}
