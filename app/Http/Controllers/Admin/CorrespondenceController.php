<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Correspondence;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CorrespondenceController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Correspondence::with(['period:id,name', 'creator:id,name']);

        if ($type = $request->string('type')->toString()) {
            $query->where('type', $type);
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('letter_number', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhere('sender_or_recipient', 'like', "%{$search}%");
            });
        }

        return Inertia::render('admin/Correspondences', [
            'letters' => $query->latest('letter_date')->latest('id')->paginate(15)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'filters' => $request->only(['type', 'search']),
            'summary' => [
                'incoming' => Correspondence::where('type', 'incoming')->count(),
                'outgoing' => Correspondence::where('type', 'outgoing')->count(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:incoming,outgoing'],
            'letter_number' => ['required', 'string', 'max:120'],
            'letter_date' => ['required', 'date'],
            'subject' => ['required', 'string', 'max:255'],
            'sender_or_recipient' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:80'],
            'status' => ['required', 'in:draft,sent,received,archived'],
            'summary' => ['nullable', 'string'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:25600'],
        ]);

        $path = null;
        $safeOriginalName = null;
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('correspondences', 'local');
            $safeOriginalName = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', basename($file->getClientOriginalName())) ?: 'surat';
        }

        $letter = Correspondence::create([
            'type' => $validated['type'],
            'letter_number' => $validated['letter_number'],
            'letter_date' => $validated['letter_date'],
            'subject' => $validated['subject'],
            'sender_or_recipient' => $validated['sender_or_recipient'],
            'category' => $validated['category'],
            'status' => $validated['status'],
            'summary' => $validated['summary'] ?? null,
            'attachment_path' => $path,
            'original_filename' => $safeOriginalName,
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'created_by' => $request->user()->id,
        ]);

        $label = $letter->type === 'incoming' ? 'Surat Masuk' : 'Surat Keluar';
        ActivityLogger::log('correspondence.created', "Mencatat {$label} \"{$letter->letter_number} — {$letter->subject}\"", $letter);

        return back()->with('success', "{$label} berhasil dicatat.");
    }

    public function update(Request $request, Correspondence $correspondence): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:incoming,outgoing'],
            'letter_number' => ['required', 'string', 'max:120'],
            'letter_date' => ['required', 'date'],
            'subject' => ['required', 'string', 'max:255'],
            'sender_or_recipient' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:80'],
            'status' => ['required', 'in:draft,sent,received,archived'],
            'summary' => ['nullable', 'string'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,doc,docx,jpg,jpeg,png', 'max:25600'],
        ]);

        $updateData = [
            'type' => $validated['type'],
            'letter_number' => $validated['letter_number'],
            'letter_date' => $validated['letter_date'],
            'subject' => $validated['subject'],
            'sender_or_recipient' => $validated['sender_or_recipient'],
            'category' => $validated['category'],
            'status' => $validated['status'],
            'summary' => $validated['summary'] ?? null,
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
        ];

        if ($request->hasFile('attachment')) {
            if ($correspondence->attachment_path && Storage::disk('local')->exists($correspondence->attachment_path)) {
                Storage::disk('local')->delete($correspondence->attachment_path);
            }
            $file = $request->file('attachment');
            $updateData['attachment_path'] = $file->store('correspondences', 'local');
            $updateData['original_filename'] = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', basename($file->getClientOriginalName())) ?: 'surat';
        }

        $correspondence->update($updateData);
        ActivityLogger::log('correspondence.updated', "Memperbarui arsip surat \"{$correspondence->letter_number} — {$correspondence->subject}\"", $correspondence);

        return back()->with('success', 'Data surat berhasil diperbarui.');
    }

    public function download(Correspondence $correspondence): StreamedResponse
    {
        if (! $correspondence->attachment_path || ! Storage::disk('local')->exists($correspondence->attachment_path)) {
            abort(404, 'Lampiran surat tidak ditemukan.');
        }

        return Storage::disk('local')->download(
            $correspondence->attachment_path,
            $correspondence->original_filename ?: 'lampiran-surat'
        );
    }

    public function destroy(Correspondence $correspondence): RedirectResponse
    {
        $number = $correspondence->letter_number;
        $correspondence->delete();
        ActivityLogger::log('correspondence.deleted', "Menghapus arsip surat \"{$number}\"");

        return back()->with('success', 'Data surat berhasil dihapus.');
    }
}

