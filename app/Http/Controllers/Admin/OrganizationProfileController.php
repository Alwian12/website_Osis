<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrganizationProfile;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationProfileController extends Controller
{
    public function edit(): Response
    {
        $profile = OrganizationProfile::first() ?? OrganizationProfile::create([
            'school_name' => 'SMK Negeri 1 Air Putih',
            'organization_name' => 'OSIS SMK Negeri 1 Air Putih',
        ]);

        return Inertia::render('admin/OrganizationProfile', [
            'profile' => $profile,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'school_name' => ['required', 'string', 'max:255'],
            'organization_name' => ['required', 'string', 'max:255'],
            'tagline' => ['nullable', 'string', 'max:255'],
            'about' => ['nullable', 'string'],
            'history' => ['nullable', 'string'],
            'vision' => ['nullable', 'string'],
            'mission' => ['nullable', 'string'],
            'objectives' => ['nullable', 'string'],
            'duties_functions' => ['nullable', 'string'],
            'ad_art_summary' => ['nullable', 'string'],
            'address' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'instagram' => ['nullable', 'string', 'max:120'],
            'youtube' => ['nullable', 'string', 'max:120'],
            'tiktok' => ['nullable', 'string', 'max:120'],
            'website' => ['nullable', 'string', 'max:255'],
        ]);

        $profile = OrganizationProfile::first() ?? OrganizationProfile::create([
            'school_name' => $validated['school_name'],
            'organization_name' => $validated['organization_name'],
        ]);
        $profile->update([
            ...$validated,
            'updated_by' => $request->user()->id,
        ]);

        ActivityLogger::log('organization.profile_updated', 'Memperbarui Profil, Visi Misi & AD/ART OSIS', $profile);

        return back()->with('success', 'Profil OSIS berhasil diperbarui.');
    }
}

