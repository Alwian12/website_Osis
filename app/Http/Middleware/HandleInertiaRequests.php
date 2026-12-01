<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use App\Models\Article;
use App\Models\Aspiration;
use App\Models\BullyingReport;
use App\Models\FinanceDue;
use App\Models\FinanceTransaction;
use App\Models\MediaGallery;
use App\Models\OfficerProfile;
use App\Models\RegistrationReport;
use App\Models\WorkProgram;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
            'badges' => fn () => $this->resolveBadges($admin),
            'kasNotice' => fn () => $this->resolveKasNotice($admin),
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

    private function resolveKasNotice(?Admin $admin): ?array
    {
        if (! $admin) {
            return null;
        }

        $studentOsisRoles = [
            'ketua',
            'wakil_ketua',
            'sekretaris',
            'wakil_sekretaris',
            'bendahara',
            'wakil_bendahara',
            'ketua_bidang',
            'anggota_bidang',
        ];

        if (! in_array($admin->role, $studentOsisRoles, true)) {
            return null;
        }

        $now = now();
        $officerProfile = OfficerProfile::where('admin_id', $admin->id)->latest('id')->first(['id']);
        $currentDue = $officerProfile
            ? FinanceDue::where('officer_profile_id', $officerProfile->id)
                ->where('year', $now->year)
                ->where('month', $now->month)
                ->first(['status', 'amount', 'paid_at'])
            : null;

        $overdueCount = $officerProfile
            ? FinanceDue::where('officer_profile_id', $officerProfile->id)
                ->where('status', 'unpaid')
                ->where(function ($q) use ($now) {
                    $q->where('year', '<', $now->year)
                        ->orWhere(fn ($sub) => $sub->where('year', $now->year)->where('month', '<', $now->month));
                })
                ->count()
            : 0;

        $globalKas = Cache::remember('osis_kas_global_summary_v1', 60, function () use ($now) {
            $totalIncome = (int) FinanceTransaction::where('type', 'income')->sum('amount');
            $totalExpense = (int) FinanceTransaction::where('type', 'expense')->sum('amount');
            $monthIncome = (int) FinanceTransaction::where('type', 'income')
                ->whereYear('transaction_date', $now->year)
                ->whereMonth('transaction_date', $now->month)
                ->sum('amount');
            $monthExpense = (int) FinanceTransaction::where('type', 'expense')
                ->whereYear('transaction_date', $now->year)
                ->whereMonth('transaction_date', $now->month)
                ->sum('amount');
            $bendaharaName = Admin::where('role', 'bendahara')
                ->where('is_active', true)
                ->value('name') ?: 'Bendahara Umum OSIS';

            return [
                'balance' => $totalIncome - $totalExpense,
                'month_income' => $monthIncome,
                'month_expense' => $monthExpense,
                'bendahara_name' => $bendaharaName,
            ];
        });

        return [
            'month_label' => $now->translatedFormat('F Y'),
            'status' => $currentDue?->status ?? 'unpaid',
            'amount' => $currentDue?->amount ?? 10000,
            'paid_at' => $currentDue?->paid_at?->toDateString(),
            'overdue_count' => $overdueCount,
            'balance' => $globalKas['balance'],
            'month_income' => $globalKas['month_income'],
            'month_expense' => $globalKas['month_expense'],
            'bendahara_name' => $globalKas['bendahara_name'],
        ];
    }

    private function resolveBadges(?Admin $admin): array
    {
        if (! $admin) {
            return ['pending_articles' => 0, 'pending_programs' => 0, 'pending_galleries' => 0, 'open_reports' => 0, 'new_aspirations' => 0, 'new_bullying' => 0];
        }

        $counts = Cache::remember('osis_badges_global_v1', 20, fn () => [
            'pending_articles' => Article::where('status', 'pending_review')->count(),
            'pending_programs' => WorkProgram::where('is_public', false)->count(),
            'pending_galleries' => MediaGallery::where('is_public', false)->count(),
            'open_reports' => RegistrationReport::whereIn('status', ['new', 'under_review', 'awaiting_info'])->count(),
            'new_aspirations' => Aspiration::where('is_archived', false)->where('status', 'new')->count(),
            'new_bullying' => BullyingReport::where('status', 'new')->count(),
        ]);

        return [
            'pending_articles' => ($admin->isSuperAdmin() || $admin->can('articles.publish')) ? $counts['pending_articles'] : 0,
            'pending_programs' => $admin->isSekretaris() ? $counts['pending_programs'] : 0,
            'pending_galleries' => $admin->isSekretaris() ? $counts['pending_galleries'] : 0,
            'open_reports' => ($admin->isSuperAdmin() || $admin->can('secretariat.view')) ? $counts['open_reports'] : 0,
            'new_aspirations' => ($admin->isSuperAdmin() || $admin->can('secretariat.view')) ? $counts['new_aspirations'] : 0,
            'new_bullying' => $admin->canAccessBullying() ? $counts['new_bullying'] : 0,
        ];
    }
}
