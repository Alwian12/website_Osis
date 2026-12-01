<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Division;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Models\SchoolLeader;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationStructureController extends Controller
{
    public function index(Request $request): Response
    {
        $periods = OrganizationPeriod::orderByDesc('start_year')->get();
        $selectedPeriodId = $request->integer('period_id')
            ?: ($periods->firstWhere('is_current', true)?->id ?? $periods->first()?->id);

        $divisions = Division::orderBy('sort_order')->get();

        $officers = OfficerProfile::with(['division:id,name', 'period:id,name'])
            ->when($selectedPeriodId, fn ($q) => $q->where('period_id', $selectedPeriodId))
            ->orderBy('sort_order')
            ->orderBy('full_name')
            ->get();

        $schoolLeaders = SchoolLeader::orderBy('sort_order')->orderBy('id')->get();

        return Inertia::render('admin/OrganizationStructure', [
            'periods' => $periods,
            'selectedPeriodId' => $selectedPeriodId,
            'divisions' => $divisions,
            'officers' => $officers,
            'schoolLeaders' => $schoolLeaders,
        ]);
    }

    public function storeOfficer(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'period_id' => ['required', 'exists:organization_periods,id'],
            'division_id' => ['required', 'exists:divisions,id'],
            'full_name' => ['required', 'string', 'max:255'],
            'position_title' => ['required', 'string', 'max:150'],
            'class_name' => ['nullable', 'string', 'max:60'],
            'responsibilities' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_public' => ['boolean'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($request->hasFile('photo')) {
            $validated['photo'] = ImageUploadService::storeOptimized($request->file('photo'), 'officers', 1200);
        }

        $officer = OfficerProfile::create([
            ...$validated,
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_public' => $validated['is_public'] ?? true,
        ]);

        ActivityLogger::log('structure.officer_created', "Menambahkan pengurus \"{$officer->full_name}\" ({$officer->position_title})", $officer);

        return back()->with('success', 'Data pengurus berhasil ditambahkan.');
    }

    public function updateOfficer(Request $request, OfficerProfile $officer): RedirectResponse
    {
        $validated = $request->validate([
            'period_id' => ['required', 'exists:organization_periods,id'],
            'division_id' => ['required', 'exists:divisions,id'],
            'full_name' => ['required', 'string', 'max:255'],
            'position_title' => ['required', 'string', 'max:150'],
            'class_name' => ['nullable', 'string', 'max:60'],
            'responsibilities' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_public' => ['boolean'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($request->hasFile('photo')) {
            if ($officer->photo) {
                Storage::disk('public')->delete($officer->photo);
            }
            $validated['photo'] = ImageUploadService::storeOptimized($request->file('photo'), 'officers', 1200);
        } else {
            unset($validated['photo']);
        }

        $officer->update($validated);
        ActivityLogger::log('structure.officer_updated', "Memperbarui pengurus \"{$officer->full_name}\"", $officer);

        return back()->with('success', 'Data pengurus diperbarui.');
    }

    public function destroyOfficer(OfficerProfile $officer): RedirectResponse
    {
        $name = $officer->full_name;
        if ($officer->photo) {
            Storage::disk('public')->delete($officer->photo);
        }
        $officer->delete();

        ActivityLogger::log('structure.officer_deleted', "Menghapus pengurus \"{$name}\"");

        return back()->with('success', 'Data pengurus dihapus.');
    }

    public function storeDivision(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $slug = Str::slug($validated['name']);
        if (Division::where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $div = Division::create([
            ...$validated,
            'slug' => $slug,
            'sort_order' => $validated['sort_order'] ?? (Division::max('sort_order') + 1),
            'is_active' => true,
        ]);

        ActivityLogger::log('structure.division_created', "Menambahkan bidang/divisi \"{$div->name}\"", $div);

        return back()->with('success', 'Bidang/divisi berhasil ditambahkan.');
    }

    public function storePeriod(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50', 'unique:organization_periods,name'],
            'theme' => ['nullable', 'string', 'max:255'],
            'start_year' => ['required', 'integer', 'min:2020', 'max:2100'],
            'end_year' => ['required', 'integer', 'gte:start_year', 'max:2100'],
            'is_current' => ['boolean'],
        ]);

        DB::transaction(function () use ($validated) {
            if (! empty($validated['is_current'])) {
                OrganizationPeriod::query()->update(['is_current' => false]);
            }

            $period = OrganizationPeriod::create($validated);
            ActivityLogger::log('structure.period_created', "Menambahkan periode kepengurusan \"{$period->name}\"", $period);
        });

        return back()->with('success', 'Periode kepengurusan berhasil ditambahkan.');
    }

    public function storeLeader(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'tier_label' => ['required', 'string', 'max:120'],
            'role_title' => ['required', 'string', 'max:120'],
            'full_name' => ['required', 'string', 'max:255'],
            'unit' => ['nullable', 'string', 'max:180'],
            'quote' => ['nullable', 'string', 'max:600'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($request->hasFile('photo')) {
            $validated['photo'] = ImageUploadService::storeOptimized($request->file('photo'), 'leaders', 800);
        }

        $leader = SchoolLeader::create([
            ...$validated,
            'role_key' => Str::slug($validated['role_title'], '_').'_'.Str::lower(Str::random(4)),
            'sort_order' => $validated['sort_order'] ?? ((SchoolLeader::max('sort_order') ?? 0) + 1),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        ActivityLogger::log('structure.leader_created', "Menambahkan pimpinan sekolah \"{$leader->full_name}\" ({$leader->role_title})", $leader);

        return back()->with('success', 'Data pimpinan/pembina sekolah berhasil ditambahkan.');
    }

    public function updateLeader(Request $request, SchoolLeader $schoolLeader): RedirectResponse
    {
        $validated = $request->validate([
            'tier_label' => ['required', 'string', 'max:120'],
            'role_title' => ['required', 'string', 'max:120'],
            'full_name' => ['required', 'string', 'max:255'],
            'unit' => ['nullable', 'string', 'max:180'],
            'quote' => ['nullable', 'string', 'max:600'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['boolean'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($request->hasFile('photo')) {
            if ($schoolLeader->photo && ! str_starts_with($schoolLeader->photo, '/images/')) {
                Storage::disk('public')->delete($schoolLeader->photo);
            }
            $validated['photo'] = ImageUploadService::storeOptimized($request->file('photo'), 'leaders', 800);
        } else {
            unset($validated['photo']);
        }

        $schoolLeader->update($validated);
        ActivityLogger::log('structure.leader_updated', "Memperbarui pimpinan sekolah \"{$schoolLeader->full_name}\" ({$schoolLeader->role_title})", $schoolLeader);

        return back()->with('success', 'Data pimpinan/pembina sekolah diperbarui.');
    }

    public function destroyLeader(SchoolLeader $schoolLeader): RedirectResponse
    {
        $name = $schoolLeader->full_name;
        if ($schoolLeader->photo && ! str_starts_with($schoolLeader->photo, '/images/')) {
            Storage::disk('public')->delete($schoolLeader->photo);
        }
        $schoolLeader->delete();

        ActivityLogger::log('structure.leader_deleted', "Menghapus pimpinan sekolah \"{$name}\"");

        return back()->with('success', 'Data pimpinan/pembina sekolah dihapus.');
    }
}

