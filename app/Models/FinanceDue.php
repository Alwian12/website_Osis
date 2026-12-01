<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FinanceDue extends Model
{
    protected $fillable = [
        'officer_profile_id',
        'year',
        'month',
        'amount',
        'status',
        'paid_at',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'month' => 'integer',
            'amount' => 'integer',
            'paid_at' => 'date',
        ];
    }

    public function officer(): BelongsTo
    {
        return $this->belongsTo(OfficerProfile::class, 'officer_profile_id');
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'recorded_by');
    }
}

