<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Competition extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'event_id',
        'name',
        'slug',
        'description',
        'poster',
        'rules',
        'requirements',
        'competition_type',
        'quota',
        'max_entries_per_class',
        'schedule',
        'location',
        'publication_status',
    ];

    protected function casts(): array
    {
        return [
            'quota' => 'integer',
            'max_entries_per_class' => 'integer',
        ];
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function registrationPeriods(): HasMany
    {
        return $this->hasMany(RegistrationPeriod::class);
    }

    public function latestRegistrationPeriod(): HasOne
    {
        return $this->hasOne(RegistrationPeriod::class)->latestOfMany('start_at');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(Participant::class);
    }

    public function publicParticipants(): HasMany
    {
        return $this->hasMany(Participant::class)
            ->where('public_visibility', true)
            ->where('verification_status', 'accepted');
    }

    public function announcements(): HasMany
    {
        return $this->hasMany(Announcement::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(RegistrationReport::class);
    }

    public function scopePublished($query)
    {
        return $query->where('publication_status', 'published');
    }
}

