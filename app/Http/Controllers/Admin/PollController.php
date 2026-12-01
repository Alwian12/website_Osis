<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Poll;
use App\Models\PollOption;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PollController extends Controller
{
    public function index(): Response
    {
        $polls = Poll::with(['options' => fn ($q) => $q->withCount('votes'), 'creator:id,name'])
            ->withCount('votes')
            ->latest()
            ->paginate(12);

        return Inertia::render('admin/Polls', [
            'polls' => $polls,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['boolean'],
            'ends_at' => ['nullable', 'date'],
            'options' => ['required', 'array', 'min:2', 'max:8'],
            'options.*' => ['required', 'string', 'max:200'],
        ]);

        $poll = DB::transaction(function () use ($validated, $request) {
            $poll = Poll::create([
                'title' => trim($validated['title']),
                'description' => $validated['description'] ?? null,
                'is_active' => $validated['is_active'] ?? true,
                'ends_at' => ! empty($validated['ends_at']) ? $validated['ends_at'] : null,
                'created_by' => $request->user()->id,
            ]);

            foreach (array_values($validated['options']) as $idx => $label) {
                $clean = trim($label);
                if ($clean === '') {
                    continue;
                }
                PollOption::create([
                    'poll_id' => $poll->id,
                    'label' => $clean,
                    'sort_order' => $idx + 1,
                ]);
            }

            return $poll;
        });

        ActivityLogger::log('poll.created', "Membuat polling siswa \"{$poll->title}\"", $poll);

        return back()->with('success', 'Polling siswa berhasil dibuat dan tayang di website publik.');
    }

    public function toggle(Poll $poll): RedirectResponse
    {
        $poll->update(['is_active' => ! $poll->is_active]);
        $state = $poll->is_active ? 'dibuka kembali' : 'ditutup';
        ActivityLogger::log('poll.toggled', "Polling \"{$poll->title}\" {$state}", $poll);

        return back()->with('success', "Polling berhasil {$state}.");
    }

    public function destroy(Poll $poll): RedirectResponse
    {
        $title = $poll->title;
        $poll->delete();
        ActivityLogger::log('poll.deleted', "Menghapus polling siswa \"{$title}\"");

        return back()->with('success', 'Polling siswa berhasil dihapus.');
    }
}

