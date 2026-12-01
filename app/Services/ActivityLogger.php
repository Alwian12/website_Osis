<?php

namespace App\Services;

use App\Models\ActivityLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;

class ActivityLogger
{
    public const CACHE_KEYS = [
        'osis_public_home_v1',
        'osis_public_profile_v1',
        'osis_public_structure_current_v1',
        'osis_public_calendar_v1',
        'osis_public_sitemap_v1',
        'osis_badges_global_v1',
        'osis_kas_global_summary_v1',
    ];

    public static function flushAppCaches(): void
    {
        foreach (self::CACHE_KEYS as $key) {
            Cache::forget($key);
        }
    }

    public static function log(
        string $activityType,
        string $description,
        ?Model $subject = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $adminId = null
    ): ActivityLog {
        self::flushAppCaches();

        return ActivityLog::create([
            'admin_id' => $adminId ?? Auth::id(),
            'activity_type' => $activityType,
            'description' => \Illuminate\Support\Str::limit($description, 250),
            'subject_type' => $subject ? $subject->getMorphClass() : null,
            'subject_id' => $subject?->getKey(),
            'old_values' => $oldValues,
            'new_values' => $newValues,
        ]);
    }
}
