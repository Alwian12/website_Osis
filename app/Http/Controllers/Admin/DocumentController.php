<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Document::with(['period:id,name', 'uploader:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('original_filename', 'like', "%{$search}%");
            });
        }

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        if ($access = $request->string('access_level')->toString()) {
            $query->where('access_level', $access);
        }

        return Inertia::render('admin/Documents', [
            'documents' => $query->latest()->paginate(15)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'filters' => $request->only(['search', 'category', 'access_level']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['required', 'in:ad_art,proposal,laporan_kegiatan,notulen,surat_masuk,surat_keluar,administrasi,keuangan,lainnya'],
            'access_level' => ['required', 'in:public,internal'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
            'file' => ['required', 'file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png', 'max:25600'],
        ]);

        $file = $request->file('file');
        // Always store in private 'local' disk and serve through controlled download routes
        $path = $file->store('documents', 'local');
        $safeOriginalName = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', basename($file->getClientOriginalName())) ?: 'dokumen';

        $doc = Document::create([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'category' => $validated['category'],
            'access_level' => $validated['access_level'],
            'file_path' => $path,
            'original_filename' => $safeOriginalName,
            'file_size' => $file->getSize(),
            'mime_type' => $file->getMimeType() ?? $file->getClientMimeType(),
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'is_archived' => false,
            'uploaded_by' => $request->user()->id,
        ]);

        ActivityLogger::log('document.uploaded', "Mengunggah dokumen \"{$doc->title}\" ({$doc->access_level})", $doc);

        return back()->with('success', 'Dokumen berhasil diunggah dengan aman.');
    }

    public function download(Document $document): StreamedResponse
    {
        if (! Storage::disk('local')->exists($document->file_path)) {
            abort(404, 'File dokumen tidak ditemukan.');
        }

        return Storage::disk('local')->download($document->file_path, $document->original_filename);
    }

    public function destroy(Document $document): RedirectResponse
    {
        $title = $document->title;
        // Soft-delete preserves physical file on private disk for safe recovery
        $document->delete();

        ActivityLogger::log('document.deleted', "Menghapus dokumen \"{$title}\"");

        return back()->with('success', 'Dokumen berhasil dihapus.');
    }
}

