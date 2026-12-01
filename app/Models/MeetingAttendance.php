<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MeetingAttendance extends Model
{
    public const STATUSES = [
        'hadir' => 'Hadir',
        'izin' => 'Izin',
        'sakit' => 'Sakit',
        'alfa' => 'Alfa',
    ];

    protected $fillable = [
        'meeting_minute_id',
        'officer_profile_id',
        'status',
        'note',
        'recorded_by',
    ];

    public function meetingMinute(): BelongsTo
    {
        return $this->belongsTo(MeetingMinute::class, 'meeting_minute_id');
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

