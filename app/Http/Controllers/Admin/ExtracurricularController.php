<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Extracurricular;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ExtracurricularController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Extracurricular::query();

        if ($search = $request->string('search')->toString()) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('coach_name', 'like', "%{$search}%"));
        }

        return Inertia::render('admin/Extracurriculars', [
            'extracurriculars' => $query->orderBy('sort_order')->orderBy('name')->paginate(15)->withQueryString(),
            'categories' => Extracurricular::CATEGORIES,
            'filters' => $request->only(['search']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateItem($request);
        $slug = Str::slug($validated['name']);
        if (Extracurricular::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $item = Extracurricular::create([
            ...$validated,
            'slug' => $slug,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('extracurricular.created', "Menambahkan ekstrakurikuler \"{$item->name}\"", $item);

        return back()->with('success', "Ekstrakurikuler \"{$item->name}\" berhasil ditambahkan.");
    }

    public function update(Request $request, Extracurricular $extracurricular): RedirectResponse
    {
        $validated = $this->validateItem($request);
        $extracurricular->update($validated);

        ActivityLogger::log('extracurricular.updated', "Memperbarui ekstrakurikuler \"{$extracurricular->name}\"", $extracurricular);

        return back()->with('success', "Ekstrakurikuler \"{$extracurricular->name}\" diperbarui.");
    }

    public function destroy(Extracurricular $extracurricular): RedirectResponse
    {
        $name = $extracurricular->name;
        $extracurricular->delete();
        ActivityLogger::log('extracurricular.deleted', "Menghapus ekstrakurikuler \"{$name}\"");

        return back()->with('success', "Ekstrakurikuler \"{$name}\" dihapus.");
    }

    private function validateItem(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'string', 'max:80'],
            'coach_name' => ['nullable', 'string', 'max:150'],
            'schedule' => ['nullable', 'string', 'max:180'],
            'location' => ['nullable', 'string', 'max:180'],
            'contact_info' => ['nullable', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'achievements' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);
    }
}

