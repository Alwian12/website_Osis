<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class MeetingMinute extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'title',
        'meeting_date',
        'location',
        'leader_name',
        'attendees_count',
        'attendees_list',
        'agenda',
        'decisions',
        'follow_up',
        'period_id',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'meeting_date' => 'date',
            'attendees_count' => 'integer',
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

