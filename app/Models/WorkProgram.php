<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class WorkProgram extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'period_id',
        'division_id',
        'name',
        'slug',
        'description',
        'objectives',
        'pic_name',
        'target_date',
        'progress_percent',
        'status',
        'is_featured',
        'is_public',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'target_date' => 'date:Y-m-d',
            'progress_percent' => 'integer',
            'is_featured' => 'boolean',
            'is_public' => 'boolean',
        ];
    }

    public function period(): BelongsTo
    {
        return $this->belongsTo(OrganizationPeriod::class, 'period_id');
    }

    public function division(): BelongsTo
    {
        return $this->belongsTo(Division::class, 'division_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }

    public function scopeVisiblePublicly($query)
    {
        return $query->where('is_public', true)->where('status', '!=', 'archived');
    }
}

