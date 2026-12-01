<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Services\ActivityLogger;
use App\Services\ImageUploadService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Article::with('author:id,name,role');

        if ($search = $request->string('search')->toString()) {
            $query->where('title', 'like', "%{$search}%");
        }

        if ($status = $request->string('status')->toString()) {
            $query->where('status', $status);
        }

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        return Inertia::render('admin/Articles', [
            'articles' => $query->latest()->paginate(10)->withQueryString(),
            'filters' => $request->only(['search', 'status', 'category']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:berita,artikel,liputan,prestasi'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string'],
            'status' => ['required', 'in:draft,pending_review,published,archived'],
            'cover_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        // Only users with articles.publish can directly publish
        if ($validated['status'] === 'published' && ! ($request->user()->isSuperAdmin() || $request->user()->can('articles.publish'))) {
            $validated['status'] = 'pending_review';
        }

        $slug = Str::slug($validated['title']);
        if (Article::withTrashed()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        $coverPath = null;
        if ($request->hasFile('cover_image')) {
            $coverPath = ImageUploadService::storeOptimized($request->file('cover_image'), 'articles', 1600);
        }

        $article = Article::create([
            ...$validated,
            'slug' => $slug,
            'cover_image' => $coverPath,
            'author_id' => $request->user()->id,
            'published_at' => $validated['status'] === 'published' ? Carbon::now() : null,
        ]);

        ActivityLogger::log('article.created', "Membuat berita/artikel \"{$article->title}\" (status: {$article->status})", $article);

        return back()->with('success', 'Berita/artikel berhasil disimpan.');
    }

    public function update(Request $request, Article $article): RedirectResponse
    {
        $canPublish = $request->user()->isSuperAdmin() || $request->user()->can('articles.publish');
        if (! $canPublish && ($article->author_id !== $request->user()->id || $article->status === 'published')) {
            abort(403, 'Anda hanya dapat mengubah draf artikel milik Anda sendiri.');
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:berita,artikel,liputan,prestasi'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string'],
            'status' => ['required', 'in:draft,pending_review,published,archived'],
            'cover_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:25600'],
        ]);

        if ($validated['status'] === 'published' && ! $canPublish) {
            $validated['status'] = 'pending_review';
        }

        if ($request->hasFile('cover_image')) {
            if ($article->cover_image) {
                Storage::disk('public')->delete($article->cover_image);
            }
            $validated['cover_image'] = ImageUploadService::storeOptimized($request->file('cover_image'), 'articles', 1600);
        } else {
            unset($validated['cover_image']);
        }

        if ($validated['status'] === 'published' && ! $article->published_at) {
            $validated['published_at'] = Carbon::now();
        }

        $article->update($validated);
        ActivityLogger::log('article.updated', "Memperbarui berita/artikel \"{$article->title}\"", $article);

        return back()->with('success', 'Berita/artikel diperbarui.');
    }

    public function publish(Request $request, Article $article): RedirectResponse
    {
        $article->update([
            'status' => 'published',
            'published_at' => $article->published_at ?? Carbon::now(),
        ]);

        ActivityLogger::log('article.published', "Menerbitkan berita/artikel \"{$article->title}\"", $article);

        return back()->with('success', "Berita \"{$article->title}\" berhasil diterbitkan ke website publik.");
    }

    public function destroy(Request $request, Article $article): RedirectResponse
    {
        $canPublish = $request->user()->isSuperAdmin() || $request->user()->can('articles.publish');
        if (! $canPublish && ($article->author_id !== $request->user()->id || $article->status === 'published')) {
            abort(403, 'Anda tidak memiliki izin untuk menghapus artikel ini.');
        }

        $title = $article->title;
        $article->delete();
        ActivityLogger::log('article.deleted', "Menghapus berita/artikel \"{$title}\"");

        return back()->with('success', 'Berita/artikel dihapus.');
    }
}

