<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Aspiration extends Model
{
    use HasFactory;

    public const CATEGORIES = [
        'Fasilitas',
        'Akademik',
        'Lingkungan sekolah',
        'Kegiatan',
        'Organisasi',
        'Lainnya',
    ];

    public const STATUSES = [
        'new' => 'Baru Masuk',
        'under_review' => 'Sedang Ditinjau',
        'in_progress' => 'Dalam Tindak Lanjut',
        'resolved' => 'Selesai',
    ];

    protected $fillable = [
        'reference_code',
        'sender_name',
        'sender_class',
        'category',
        'subject',
        'message',
        'status',
        'internal_notes',
        'is_archived',
        'handled_by',
        'ip_hash',
    ];

    protected $hidden = [
        'ip_hash',
    ];

    protected function casts(): array
    {
        return [
            'is_archived' => 'boolean',
        ];
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'handled_by');
    }
}

