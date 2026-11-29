<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Division extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function officers(): HasMany
    {
        return $this->hasMany(OfficerProfile::class, 'division_id')->orderBy('sort_order');
    }

    public function workPrograms(): HasMany
    {
        return $this->hasMany(WorkProgram::class, 'division_id');
    }
}

