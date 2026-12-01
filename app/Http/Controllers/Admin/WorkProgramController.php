<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Division;
use App\Models\OrganizationPeriod;
use App\Models\WorkProgram;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class WorkProgramController extends Controller
{
    private function isSekbidRole($admin): bool
    {
        return in_array($admin->role, ['ketua_bidang', 'anggota_bidang'], true);
    }

    public function index(Request $request): Response
    {
        $admin = $request->user();
        $isSekbid = $this->isSekbidRole($admin);

        $query = WorkProgram::with(['division:id,name', 'period:id,name', 'creator:id,name', 'pembinaReviewer:id,name']);

        // Sekbid roles only see their own Sekbid's work programs (deny all if division_id is null)
        if ($isSekbid) {
            if (! $admin->division_id) {
                $query->whereRaw('1 = 0');
            } else {
                $query->where('division_id', $admin->division_id);
            }
        } elseif ($divisionId = $request->integer('division_id')) {
            $query->where('division_id', $divisionId);
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('pic_name', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        $divisionsQuery = Division::where('is_active', true)->orderBy('sort_order');
        if ($isSekbid && $admin->division_id) {
            $divisionsQuery->where('id', $admin->division_id);
        }

        return Inertia::render('admin/WorkPrograms', [
            'programs' => $query->orderBy('is_public')->latest()->paginate(12)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name', 'is_current']),
            'divisions' => $divisionsQuery->get(['id', 'name']),
            'filters' => $request->only(['search', 'division_id', 'status']),
            'isSekbidScoped' => $isSekbid,
            'userDivisionId' => $admin->division_id,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $admin = $request->user();
        $isSekbid = $this->isSekbidRole($admin);

        $validated = $request->validate([
            'period_id' => ['required', 'exists:organization_periods,id'],
            'division_id' => ['nullable', 'exists:divisions,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'objectives' => ['nullable', 'string'],
            'pic_name' => ['nullable', 'string', 'max:150'],
            'target_date' => ['nullable', 'date'],
            'progress_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'status' => ['required', 'in:planned,in_progress,completed,postponed,archived'],
            'is_featured' => ['boolean'],
            'is_public' => ['boolean'],
        ]);

        // Lock Ketua Sekbid to their own division and require Sekretaris ACC before publishing
        if ($isSekbid) {
            $validated['division_id'] = $admin->division_id;
            $validated['is_featured'] = false;
            $validated['is_public'] = false;
        }

        $slug = Str::slug($validated['name']);
        if (WorkProgram::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $program = WorkProgram::create([
            ...$validated,
            'slug' => $slug,
            'is_featured' => $validated['is_featured'] ?? false,
            'is_public' => $validated['is_public'] ?? true,
            'created_by' => $admin->id,
        ]);

        ActivityLogger::log('program.created', "Membuat program kerja \"{$program->name}\"", $program);

        $msg = $isSekbid
            ? 'Program kerja Sekbid berhasil diajukan dan menunggu ACC Sekretaris untuk tayang di website.'
            : 'Program kerja berhasil ditambahkan.';

        return back()->with('success', $msg);
    }

    public function update(Request $request, WorkProgram $workProgram): RedirectResponse
    {
        $admin = $request->user();
        $isSekbid = $this->isSekbidRole($admin);

        if ($isSekbid && (! $admin->division_id || $workProgram->division_id !== $admin->division_id)) {
            abort(403, 'Anda hanya dapat mengubah program kerja milik Sekbid Anda sendiri.');
        }

        $validated = $request->validate([
            'period_id' => ['required', 'exists:organization_periods,id'],
            'division_id' => ['nullable', 'exists:divisions,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'objectives' => ['nullable', 'string'],
            'pic_name' => ['nullable', 'string', 'max:150'],
            'target_date' => ['nullable', 'date'],
            'progress_percent' => ['required', 'integer', 'min:0', 'max:100'],
            'status' => ['required', 'in:planned,in_progress,completed,postponed,archived'],
            'is_featured' => ['boolean'],
            'is_public' => ['boolean'],
        ]);

        if ($isSekbid) {
            $validated['division_id'] = $admin->division_id;
            $validated['is_featured'] = $workProgram->is_featured;
            $publicContentChanged = $validated['name'] !== $workProgram->name
                || ($validated['description'] ?? null) !== $workProgram->description
                || ($validated['objectives'] ?? null) !== $workProgram->objectives;
            $validated['is_public'] = $workProgram->is_public && ! $publicContentChanged;
        }

        $old = $workProgram->only(['status', 'progress_percent']);
        $workProgram->update($validated);

        ActivityLogger::log(
            'program.updated',
            "Memperbarui program kerja \"{$workProgram->name}\" (progres: {$workProgram->progress_percent}%)",
            $workProgram,
            $old,
            $workProgram->only(['status', 'progress_percent'])
        );

        return back()->with('success', 'Program kerja diperbarui.');
    }

    public function approve(WorkProgram $workProgram): RedirectResponse
    {
        $workProgram->update(['is_public' => true]);

        ActivityLogger::log(
            'program.approved',
            "Menyetujui (ACC) program kerja \"{$workProgram->name}\" untuk tayang di website publik",
            $workProgram
        );

        return back()->with('success', "Program kerja \"{$workProgram->name}\" telah di-ACC dan tayang di website publik.");
    }

    public function pembinaReview(Request $request, WorkProgram $workProgram): RedirectResponse
    {
        $validated = $request->validate([
            'pembina_status' => ['required', 'in:approved,revision,noted'],
            'pembina_note' => ['nullable', 'string', 'max:2000'],
        ]);

        $workProgram->update([
            'pembina_status' => $validated['pembina_status'],
            'pembina_note' => $validated['pembina_note'] ?? null,
            'pembina_reviewed_at' => now(),
            'pembina_reviewed_by' => $request->user()->id,
        ]);

        ActivityLogger::log(
            'program.pembina_reviewed',
            "Pembina memberikan disposisi ({$validated['pembina_status']}) pada program kerja \"{$workProgram->name}\"",
            $workProgram
        );

        return back()->with('success', "Disposisi Pembina untuk \"{$workProgram->name}\" berhasil disimpan.");
    }

    public function destroy(Request $request, WorkProgram $workProgram): RedirectResponse
    {
        $admin = $request->user();
        if ($this->isSekbidRole($admin)) {
            if (! $admin->division_id || $workProgram->division_id !== $admin->division_id) {
                abort(403, 'Anda hanya dapat menghapus program kerja milik Sekbid Anda sendiri.');
            }
            if ($workProgram->is_public) {
                abort(403, 'Program kerja yang sudah di-ACC Sekretaris tidak dapat dihapus oleh Sekbid.');
            }
        }

        $name = $workProgram->name;
        $workProgram->delete();
        ActivityLogger::log('program.deleted', "Menghapus program kerja \"{$name}\"");

        return back()->with('success', 'Program kerja dihapus.');
    }
}
