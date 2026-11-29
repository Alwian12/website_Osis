<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\Article;
use App\Models\Aspiration;
use App\Models\BullyingReport;
use App\Models\MediaGallery;
use App\Models\RegistrationReport;
use App\Models\WorkProgram;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        /** @var Admin|null $admin */
        $admin = $request->user();

        return [
            ...parent::share($request),
            'auth' => [
                'admin' => $admin ? [
                    'id' => $admin->id,
                    'name' => $admin->name,
                    'email' => $admin->email,
                    'role' => $admin->role,
                    'role_label' => Admin::ROLES[$admin->role] ?? ucfirst($admin->role),
                    'portal_prefix' => $admin->portalPrefix(),
                    'position_title' => $admin->position_title,
                    'division_id' => $admin->division_id,
                    'division_name' => $admin->division?->name,
                    'is_active' => (bool) $admin->is_active,
                    'is_super_admin' => $admin->isSuperAdmin(),
                    'permissions' => $admin->isSuperAdmin()
                        ? ['*']
                        : $admin->getAllPermissions()->pluck('name')->values()->all(),
                ] : null,
            ],
            'badges' => fn () => $admin ? [
                'pending_articles' => ($admin->isSuperAdmin() || $admin->can('articles.publish'))
                    ? Article::where('status', 'pending_review')->count()
                    : 0,
                'pending_programs' => $admin->isSekretaris()
                    ? WorkProgram::where('is_public', false)->count()
                    : 0,
                'pending_galleries' => $admin->isSekretaris()
                    ? MediaGallery::where('is_public', false)->count()
                    : 0,
                'open_reports' => ($admin->isSuperAdmin() || $admin->can('secretariat.view'))
                    ? RegistrationReport::whereIn('status', ['new', 'under_review', 'awaiting_info'])->count()
                    : 0,
                'new_aspirations' => ($admin->isSuperAdmin() || $admin->can('secretariat.view'))
                    ? Aspiration::where('is_archived', false)->where('status', 'new')->count()
                    : 0,
                'new_bullying' => $admin->canAccessBullying()
                    ? BullyingReport::where('status', 'new')->count()
                    : 0,
            ] : ['pending_articles' => 0, 'pending_programs' => 0, 'pending_galleries' => 0, 'open_reports' => 0, 'new_aspirations' => 0, 'new_bullying' => 0],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'report_number' => fn () => $request->session()->get('report_number'),
                'bullying_ticket' => fn () => $request->session()->get('bullying_ticket'),
                'bullying_track' => fn () => $request->session()->get('bullying_track'),
            ],
            'appName' => config('app.name', 'OSIS SMKN 1 Air Putih'),
        ];
    }
}
