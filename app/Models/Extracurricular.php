<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Extracurricular extends Model
{
    use SoftDeletes;

    public const CATEGORIES = [
        'Kepemimpinan & Disiplin',
        'Olahraga',
        'Seni & Budaya',
        'Keagamaan',
        'Teknologi & Vokasi',
        'Kemanusiaan & Lingkungan',
    ];

    protected $fillable = [
        'name',
        'slug',
        'category',
        'coach_name',
        'schedule',
        'location',
        'contact_info',
        'description',
        'achievements',
        'is_active',
        'sort_order',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'created_by');
    }
}

