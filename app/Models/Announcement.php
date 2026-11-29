<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Announcement extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'event_id',
        'competition_id',
        'title',
        'slug',
        'content',
        'image',
        'publication_status',
        'published_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
        ];
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(Event::class);
    }

    public function competition(): BelongsTo
    {
        return $this->belongsTo(Competition::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function scopeVisiblePublicly($query)
    {
        return $query->where(function ($q) {
            $q->where('publication_status', 'published')
                ->orWhere(function ($sub) {
                    $sub->where('publication_status', 'scheduled')
                        ->whereNotNull('published_at')
                        ->where('published_at', '<=', Carbon::now());
                });
        });
    }
}

