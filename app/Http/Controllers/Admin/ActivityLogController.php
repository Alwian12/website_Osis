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
        $query = ActivityLog::with('admin:id,name,role');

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

        return Inertia::render('admin/ActivityLogs', [
            'logs' => $query->latest()->paginate(20)->withQueryString(),
            'admins' => Admin::orderBy('name')->get(['id', 'name', 'role']),
            'filters' => $request->only(['search', 'admin_id', 'activity_type']),
        ]);
    }
}

