<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Admin;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var Admin $currentAdmin */
        $currentAdmin = $request->user();
        $canSeeBullying = $currentAdmin->canAccessBullying();

        $query = ActivityLog::with('admin:id,name,role');

        if (! $canSeeBullying) {
            $query->where('activity_type', 'not like', 'bullying.%');
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                    ->orWhere('activity_type', 'like', "%{$search}%");
            });
        }

        if ($adminId = $request->integer('admin_id')) {
            $query->where('admin_id', $adminId);
        }

        if ($type = $request->string('activity_type')->toString()) {
            $query->where('activity_type', 'like', "{$type}%");
        }

        $adminsQuery = Admin::orderBy('name');
        if (! $canSeeBullying) {
            $adminsQuery->where('role', '!=', 'guru_bk');
        }

        return Inertia::render('admin/ActivityLogs', [
            'logs' => $query->latest()->paginate(20)->withQueryString(),
            'admins' => $adminsQuery->get(['id', 'name', 'role']),
            'filters' => $request->only(['search', 'admin_id', 'activity_type']),
        ]);
    }
}

