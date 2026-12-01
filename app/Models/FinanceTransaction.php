<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class FinanceTransaction extends Model
{
    use SoftDeletes;

    public const INCOME_CATEGORIES = [
        'iuran_kas' => 'Iuran Kas Pengurus',
        'dana_sekolah' => 'Dana Sekolah / BOS',
        'sponsor' => 'Sponsor & Donasi',
        'kegiatan' => 'Pemasukan Kegiatan / Bazar',
        'lainnya' => 'Pemasukan Lainnya',
    ];

    public const EXPENSE_CATEGORIES = [
        'kegiatan' => 'Pelaksanaan Kegiatan & Lomba',
        'konsumsi' => 'Konsumsi Rapat / Panitia',
        'atk' => 'ATK & Kesekretariatan',
        'perlengkapan' => 'Perlengkapan, Spanduk & Dekorasi',
        'hadiah' => 'Hadiah, Piala & Sertifikat',
        'sosial' => 'Bantuan Sosial & Kesehatan',
        'lainnya' => 'Pengeluaran Lainnya',
    ];

    protected $fillable = [
        'period_id',
        'type',
        'category',
        'title',
        'amount',
        'transaction_date',
        'payment_method',
        'reference_code',
        'description',
        'receipt_path',
        'receipt_name',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'transaction_date' => 'date',
        ];
    }

    public function period(): BelongsTo
    {
        return $this->belongsTo(OrganizationPeriod::class, 'period_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }
}

