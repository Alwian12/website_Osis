<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RegistrationPeriod extends Model
{
    use HasFactory;

    protected $fillable = [
        'competition_id',
        'start_at',
        'end_at',
        'quota',
        'status',
        'manual_override',
    ];

    protected $appends = ['effective_status'];

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'quota' => 'integer',
            'manual_override' => 'boolean',
        ];
    }

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function getEffectiveStatusAttribute(): string
    {
        if ($this->manual_override || $this->status === 'unavailable') {
            return $this->status;
        }

        $now = Carbon::now();

        if ($now->lt($this->start_at)) {
            return 'upcoming';
        }

        if ($now->between($this->start_at, $this->end_at)) {
            return 'open';
        }

        return 'closed';
    }
}

