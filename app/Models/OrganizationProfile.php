<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrganizationProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'school_name',
        'organization_name',
        'tagline',
        'about',
        'history',
        'vision',
        'mission',
        'objectives',
        'duties_functions',
        'ad_art_summary',
        'address',
        'email',
        'phone',
        'instagram',
        'youtube',
        'tiktok',
        'website',
        'updated_by',
    ];

    public function updater(): BelongsTo
    {
        return $this->belongsTo(Admin::class, 'updated_by');
    }
}

