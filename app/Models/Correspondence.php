<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Correspondence extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'type',
        'letter_number',
        'letter_date',
        'subject',
        'sender_or_recipient',
        'category',
        'status',
        'summary',
        'attachment_path',
        'original_filename',
        'period_id',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'letter_date' => 'date',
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

