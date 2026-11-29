<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Division;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Role;

class AccountManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Admin::with(['division:id,name', 'roles:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('position_title', 'like', "%{$search}%");
            });
        }

        if ($role = $request->string('role')->toString()) {
            $query->where('role', $role);
        }

        if ($request->filled('status') && in_array($request->status, ['0', '1'], true)) {
            $query->where('is_active', (bool) $request->status);
        }

        $rolesOverview = Role::with('permissions:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn ($r) => [
                'name' => $r->name,
                'label' => Admin::ROLES[$r->name] ?? $r->name,
                'permissions_count' => $r->permissions->count(),
                'permissions' => $r->permissions->pluck('name')->values(),
            ]);

        return Inertia::render('admin/Accounts', [
            'accounts' => $query->orderByDesc('is_active')->orderBy('name')->paginate(15)->withQueryString(),
            'divisions' => Division::where('is_active', true)->orderBy('sort_order')->get(['id', 'name']),
            'roles' => Admin::ROLES,
            'rolesOverview' => $rolesOverview,
            'filters' => $request->only(['search', 'role', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validRoles = implode(',', array_keys(Admin::ROLES));

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:admins,email'],
            'password' => ['required', 'string', Password::min(8)],
            'role' => ['required', "in:{$validRoles}"],
            'position_title' => ['nullable', 'string', 'max:150'],
            'division_id' => ['nullable', 'exists:divisions,id'],
            'is_active' => ['boolean'],
        ]);

        $account = DB::transaction(function () use ($validated) {
            $admin = Admin::create([
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'password' => Hash::make($validated['password']),
                'role' => $validated['role'],
                'position_title' => ! empty($validated['position_title']) ? $validated['position_title'] : (Admin::ROLES[$validated['role']] ?? null),
                'division_id' => ! empty($validated['division_id']) ? $validated['division_id'] : null,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            if (Role::where('name', $validated['role'])->exists()) {
                $admin->syncRoles([$validated['role']]);
            }

            ActivityLogger::log(
                'account.created',
                "Membuat akun pengurus \"{$admin->name}\" (Role: {$admin->role})",
                $admin,
                null,
                $admin->only(['name', 'email', 'role', 'is_active'])
            );

            return $admin;
        });

        return back()->with('success', "Akun {$account->name} berhasil dibuat.");
    }

    public function update(Request $request, Admin $account): RedirectResponse
    {
        $validRoles = implode(',', array_keys(Admin::ROLES));

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:admins,email,'.$account->id],
            'role' => ['required', "in:{$validRoles}"],
            'position_title' => ['nullable', 'string', 'max:150'],
            'division_id' => ['nullable', 'exists:divisions,id'],
            'is_active' => ['boolean'],
            'new_password' => ['nullable', 'string', Password::min(8)],
        ]);

        if ($account->id === $request->user()->id && isset($validated['is_active']) && ! $validated['is_active']) {
            return back()->with('error', 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
        }

        DB::transaction(function () use ($account, $validated) {
            $old = $account->only(['name', 'email', 'role', 'is_active', 'position_title']);

            $updateData = [
                'name' => trim($validated['name']),
                'email' => strtolower(trim($validated['email'])),
                'role' => $validated['role'],
                'position_title' => ! empty($validated['position_title']) ? $validated['position_title'] : (Admin::ROLES[$validated['role']] ?? null),
                'division_id' => ! empty($validated['division_id']) ? $validated['division_id'] : null,
                'is_active' => $validated['is_active'] ?? $account->is_active,
            ];

            if (! empty($validated['new_password'])) {
                $updateData['password'] = Hash::make($validated['new_password']);
            }

            $account->update($updateData);

            if (Role::where('name', $validated['role'])->exists()) {
                $account->syncRoles([$validated['role']]);
            }

            ActivityLogger::log(
                $old['role'] !== $account->role ? 'account.role_changed' : 'account.updated',
                "Memperbarui akun pengurus \"{$account->name}\" (Role: {$account->role}, Aktif: ".($account->is_active ? 'Ya' : 'Tidak').')',
                $account,
                $old,
                $account->only(['name', 'email', 'role', 'is_active', 'position_title'])
            );
        });

        return back()->with('success', "Akun {$account->name} berhasil diperbarui.");
    }

    public function toggleActive(Request $request, Admin $account): RedirectResponse
    {
        if ($account->id === $request->user()->id) {
            return back()->with('error', 'Anda tidak dapat menonaktifkan akun Anda sendiri.');
        }

        $old = ['is_active' => $account->is_active];
        $account->update(['is_active' => ! $account->is_active]);

        ActivityLogger::log(
            $account->is_active ? 'account.activated' : 'account.disabled',
            ($account->is_active ? 'Mengaktifkan kembali' : 'Menonaktifkan')." akun \"{$account->name}\"",
            $account,
            $old,
            ['is_active' => $account->is_active]
        );

        return back()->with('success', 'Status akun berhasil diperbarui.');
    }
}

