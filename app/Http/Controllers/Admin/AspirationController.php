<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Aspiration;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AspirationController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Aspiration::with('handler:id,name')
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->string('status')))
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->string('category')))
            ->when($request->string('archived')->toString() === 'only', fn ($q) => $q->where('is_archived', true))
            ->when($request->string('archived')->toString() !== 'only', fn ($q) => $q->where('is_archived', false))
            ->when($request->filled('search'), function ($q) use ($request) {
                $s = $request->string('search')->toString();
                $q->where(fn ($w) => $w
                    ->where('reference_code', 'like', "%{$s}%")
                    ->orWhere('subject', 'like', "%{$s}%")
                    ->orWhere('message', 'like', "%{$s}%")
                    ->orWhere('sender_name', 'like', "%{$s}%"));
            })
            ->latest();

        return Inertia::render('admin/Aspirations', [
            'aspirations' => $query->paginate(15)->withQueryString(),
            'filters' => $request->only(['status', 'category', 'archived', 'search']),
            'categories' => Aspiration::CATEGORIES,
            'statuses' => Aspiration::STATUSES,
            'counts' => [
                'new' => Aspiration::where('is_archived', false)->where('status', 'new')->count(),
                'under_review' => Aspiration::where('is_archived', false)->where('status', 'under_review')->count(),
                'in_progress' => Aspiration::where('is_archived', false)->where('status', 'in_progress')->count(),
                'resolved' => Aspiration::where('is_archived', false)->where('status', 'resolved')->count(),
                'archived' => Aspiration::where('is_archived', true)->count(),
            ],
        ]);
    }

    public function update(Request $request, Aspiration $aspiration): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(array_keys(Aspiration::STATUSES))],
            'internal_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $aspiration->update([
            'status' => $validated['status'],
            'internal_notes' => $validated['internal_notes'] ?? null,
            'handled_by' => $request->user()->id,
        ]);

        ActivityLogger::log(
            'aspiration.updated',
            "Memperbarui status aspirasi {$aspiration->reference_code} menjadi {$validated['status']}",
            $aspiration
        );

        return back()->with('success', "Status aspirasi {$aspiration->reference_code} berhasil diperbarui.");
    }

    public function toggleArchive(Aspiration $aspiration): RedirectResponse
    {
        $aspiration->update(['is_archived' => ! $aspiration->is_archived]);

        ActivityLogger::log(
            'aspiration.archived',
            ($aspiration->is_archived ? 'Mengarsipkan' : 'Memulihkan')." aspirasi {$aspiration->reference_code}",
            $aspiration
        );

        return back()->with('success', $aspiration->is_archived ? 'Aspirasi diarsipkan.' : 'Aspirasi dipulihkan dari arsip.');
    }

    public function destroy(Aspiration $aspiration): RedirectResponse
    {
        $code = $aspiration->reference_code;
        $aspiration->delete();

        ActivityLogger::log('aspiration.deleted', "Menghapus aspirasi {$code}");

        return back()->with('success', "Aspirasi {$code} dihapus.");
    }
}

