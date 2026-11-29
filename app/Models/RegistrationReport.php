<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RegistrationReport extends Model
{
    use HasFactory;

    public const REPORT_TYPES = [
        'name_missing',
        'wrong_name',
        'wrong_class',
        'wrong_competition',
        'registration_missing',
        'wrong_info',
        'other',
    ];

    public const STATUSES = [
        'new',
        'under_review',
        'awaiting_info',
        'resolved',
        'rejected',
    ];

    protected $fillable = [
        'report_number',
        'reporter_name',
        'reporter_class',
        'competition_id',
        'participant_reference',
        'report_type',
        'description',
        'contact_info',
        'status',
    ];

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(ReportUpdate::class, 'report_id')->latest();
    }
}

