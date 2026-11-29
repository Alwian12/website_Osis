<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BullyingReport extends Model
{
    use HasFactory;

    public const CATEGORIES = [
        'Fisik (Memukul, Mendorong, Merusak Barang)',
        'Verbal (Mengejek, Menghina, Mengancam)',
        'Siber / Media Sosial (Cyberbullying)',
        'Pengucilan / Intimidasi Sosial',
        'Pemalakan / Pemaksaan',
        'Lainnya',
    ];

    public const STATUSES = [
        'new' => 'Laporan Masuk',
        'investigating' => 'Sedang Ditelaah Guru BK',
        'counseling' => 'Proses Konseling / Mediasi',
        'resolved' => 'Selesai Ditangani',
        'archived' => 'Diarsipkan',
    ];

    public const URGENCIES = [
        'low' => 'Rendah',
        'medium' => 'Sedang',
        'high' => 'Tinggi',
        'urgent' => 'Darurat',
    ];

    protected $fillable = [
        'ticket_code',
        'tracking_pin_hash',
        'reporter_role',
        'reporter_name',
        'reporter_class',
        'reporter_contact',
        'category',
        'reported_person',
        'incident_location',
        'incident_date',
        'chronology',
        'evidence_path',
        'evidence_name',
        'urgency',
        'status',
        'bk_response',
        'internal_notes',
        'handled_by',
        'ip_hash',
    ];

    protected $hidden = [
        'tracking_pin_hash',
        'ip_hash',
    ];

    protected function casts(): array
    {
        return [
            'incident_date' => 'date:Y-m-d',
        ];
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'handled_by');
    }
}

