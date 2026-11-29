<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OfficerProfile;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AccountSettingsController extends Controller
{
    public function index(Request $request): Response
    {
        $admin = $request->user();
        $officerProfile = OfficerProfile::with('division:id,name')
            ->where('admin_id', $admin->id)
            ->latest('id')
            ->first();

        return Inertia::render('admin/Settings', [
            'admin' => $admin->only(['id', 'name', 'email', 'role', 'position_title']),
            'officerProfile' => $officerProfile ? [
                'id' => $officerProfile->id,
                'full_name' => $officerProfile->full_name,
                'position_title' => $officerProfile->position_title,
                'division_name' => $officerProfile->division?->name,
                'class_name' => $officerProfile->class_name,
                'hobby' => $officerProfile->hobby,
                'responsibilities' => $officerProfile->responsibilities,
                'photo' => $officerProfile->photo,
            ] : null,
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $admin = $request->user();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:admins,email,'.$admin->id],
        ]);

        $old = $admin->only(['name', 'email']);
        $admin->update($validated);

        // Keep linked public officer profile name in sync
        OfficerProfile::where('admin_id', $admin->id)->update(['full_name' => $validated['name']]);

        ActivityLogger::log('account.profile_updated', 'Memperbarui profil akun pengurus', $admin, $old, $validated);

        return back()->with('success', 'Profil akun berhasil diperbarui.');
    }

    public function updateOfficerProfile(Request $request): RedirectResponse
    {
        $admin = $request->user();
        $officer = OfficerProfile::where('admin_id', $admin->id)->latest('id')->firstOrFail();

        $validated = $request->validate([
            'class_name' => ['nullable', 'string', 'max:60'],
            'hobby' => ['nullable', 'string', 'max:180'],
            'responsibilities' => ['nullable', 'string', 'max:1000'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($request->hasFile('photo')) {
            if ($officer->photo && Storage::disk('public')->exists($officer->photo)) {
                Storage::disk('public')->delete($officer->photo);
            }
            $validated['photo'] = ImageUploadService::storeOptimized($request->file('photo'), 'officers', 1200);
        } else {
            unset($validated['photo']);
        }

        $officer->update($validated);

        ActivityLogger::log(
            'account.officer_profile_updated',
            "Memperbarui foto/visi pribadi di Struktur OSIS: {$officer->full_name}",
            $officer
        );

        return back()->with('success', 'Profil publik Anda di halaman Struktur OSIS berhasil diperbarui!');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $admin = $request->user();

        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $admin->update([
            'password' => Hash::make($validated['password']),
        ]);

        ActivityLogger::log('account.password_updated', 'Mengubah password akun pengurus', $admin);

        return back()->with('success', 'Password berhasil diubah.');
    }
}
