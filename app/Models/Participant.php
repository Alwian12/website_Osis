<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Participant extends Model
{
    use HasFactory, SoftDeletes;

    public const STATUSES = [
        'pending_verification',
        'under_review',
        'needs_revision',
        'accepted',
        'rejected',
    ];

    protected $fillable = [
        'competition_id',
        'school_class_id',
        'registration_number',
        'full_name',
        'class',
        'team_name',
        'members',
        'verification_status',
        'public_visibility',
        'notes',
        'registered_at',
        'status_updated_at',
        'status_updated_by',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'public_visibility' => 'boolean',
            'registered_at' => 'datetime',
            'status_updated_at' => 'datetime',
        ];
    }

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function statusUpdater(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'status_updated_by');
    }

    public function scopePubliclyVisible($query)
    {
        return $query->where('public_visibility', true)
            ->where('verification_status', 'accepted');
    }
}

