<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Extracurricular;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ExtracurricularPublicController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Extracurricular::where('is_active', true);

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }

        $achievements = Article::published()
            ->where('category', 'prestasi')
            ->with('author:id,name')
            ->latest('published_at')
            ->limit(6)
            ->get(['id', 'title', 'slug', 'excerpt', 'cover_image', 'published_at', 'author_id']);

        return Inertia::render('public/Extracurriculars', [
            'extracurriculars' => $query->orderBy('sort_order')->orderBy('name')->get(),
            'categories' => Extracurricular::CATEGORIES,
            'achievements' => $achievements,
            'filters' => $request->only(['category']),
        ]);
    }
}

