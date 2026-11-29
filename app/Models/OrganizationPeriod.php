<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OrganizationPeriod extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'theme',
        'start_year',
        'end_year',
        'is_current',
    ];

    protected function casts(): array
    {
        return [
            'is_current' => 'boolean',
        ];
    }

    public function officers(): HasMany
    {
        return $this->hasMany(OfficerProfile::class, 'period_id');
    }

    public function workPrograms(): HasMany
    {
        return $this->hasMany(WorkProgram::class, 'period_id');
    }
}

