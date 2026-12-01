<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\MediaGallery;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController extends Controller
{
    private function isSekbidRole($admin): bool
    {
        return in_array($admin->role, ['ketua_bidang', 'anggota_bidang'], true);
    }

    public function index(Request $request): Response
    {
        $admin = $request->user();
        $isSekbid = $this->isSekbidRole($admin);

        $query = MediaGallery::with(['period:id,name', 'event:id,name', 'uploader:id,name,division_id']);

        if ($isSekbid) {
            // Sekbid sees their own / division's uploaded bukti dokumentasi
            $query->whereHas('uploader', function ($q) use ($admin) {
                if ($admin->division_id) {
                    $q->where('division_id', $admin->division_id);
                } else {
                    $q->where('id', $admin->id);
                }
            });
        }

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        return Inertia::render('admin/Galleries', [
            'galleries' => $query->orderBy('is_public')->latest('activity_date')->latest()->paginate(12)->withQueryString(),
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'events' => Event::orderByDesc('start_date')->get(['id', 'name']),
            'filters' => $request->only(['category']),
            'isSekbidScoped' => $isSekbid,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $admin = $request->user();
        $canDirectPublish = $admin->isSekretaris();

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string'],
            'activity_date' => ['nullable', 'date'],
            'period_id' => ['nullable', 'exists:organization_periods,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'is_public' => ['boolean'],
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        $path = ImageUploadService::storeOptimized($request->file('image'), 'galleries', 1600);

        $isPublic = $canDirectPublish ? (bool) ($validated['is_public'] ?? true) : false;

        $item = MediaGallery::create([
            'title' => $validated['title'],
            'category' => $validated['category'],
            'description' => $validated['description'] ?? null,
            'activity_date' => $validated['activity_date'] ?? null,
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'event_id' => ! empty($validated['event_id']) ? $validated['event_id'] : null,
            'is_public' => $isPublic,
            'image_path' => $path,
            'uploaded_by' => $admin->id,
        ]);

        ActivityLogger::log('gallery.created', "Mengunggah bukti dokumentasi \"{$item->title}\"", $item);

        $msg = $isPublic
            ? 'Dokumentasi foto berhasil diunggah dan tayang di galeri publik.'
            : 'Bukti dokumentasi berhasil diunggah dan menunggu ACC Sekretaris untuk tayang di website.';

        return back()->with('success', $msg);
    }

    public function approve(MediaGallery $gallery): RedirectResponse
    {
        $gallery->update(['is_public' => true]);

        ActivityLogger::log(
            'gallery.approved',
            "Menyetujui (ACC) dokumentasi \"{$gallery->title}\" untuk tayang di galeri publik",
            $gallery
        );

        return back()->with('success', "Foto \"{$gallery->title}\" telah di-ACC dan tayang di website publik.");
    }

    public function destroy(Request $request, MediaGallery $gallery): RedirectResponse
    {
        $admin = $request->user();
        $gallery->loadMissing('uploader:id,division_id');

        if (! $admin->isSekretaris()) {
            $isDivisionCoordinator = $admin->role === 'ketua_bidang'
                && $admin->division_id
                && $gallery->uploader?->division_id === $admin->division_id;
            $isOwner = $gallery->uploaded_by === $admin->id;

            if ($gallery->is_public || (! $isOwner && ! $isDivisionCoordinator)) {
                abort(403, 'Anda hanya dapat menghapus bukti dokumentasi yang belum di-ACC sesuai kewenangan Anda.');
            }
        }

        $title = $gallery->title;
        if ($gallery->image_path) {
            Storage::disk('public')->delete($gallery->image_path);
        }
        $gallery->delete();

        ActivityLogger::log('gallery.deleted', "Menghapus dokumentasi \"{$title}\"");

        return back()->with('success', 'Dokumentasi dihapus.');
    }
}
