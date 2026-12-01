<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Poll;
use App\Models\PollVote;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PollPublicController extends Controller
{
    private function voterHash(Request $request): string
    {
        $token = $request->cookie('osis_voter_id') ?: $request->session()->getId();

        return hash('sha256', $token.'|'.config('app.key'));
    }

    public function index(Request $request): Response
    {
        $voterHash = $this->voterHash($request);

        $polls = Poll::with(['options' => fn ($q) => $q->withCount('votes')])
            ->withCount('votes')
            ->orderByDesc('is_active')
            ->latest()
            ->get();

        $myVotes = PollVote::where('voter_hash', $voterHash)
            ->pluck('poll_option_id', 'poll_id');

        $payload = $polls->map(function (Poll $poll) use ($myVotes, $request) {
            $totalVotes = (int) $poll->votes_count;

            return [
                'id' => $poll->id,
                'title' => $poll->title,
                'description' => $poll->description,
                'is_open' => $poll->isOpen(),
                'ends_at' => $poll->ends_at?->toIso8601String(),
                'total_votes' => $totalVotes,
                'my_option_id' => $myVotes->get($poll->id) ?? $request->session()->get("voted_poll_{$poll->id}"),
                'options' => $poll->options->map(fn ($opt) => [
                    'id' => $opt->id,
                    'label' => $opt->label,
                    'votes_count' => (int) $opt->votes_count,
                    'percent' => $totalVotes > 0 ? (int) round(($opt->votes_count / $totalVotes) * 100) : 0,
                ])->values(),
            ];
        })->values();

        return Inertia::render('public/Polls', [
            'polls' => $payload,
        ]);
    }

    public function vote(Request $request, Poll $poll): RedirectResponse
    {
        if (! $poll->isOpen()) {
            return back()->with('error', 'Polling ini sudah ditutup.');
        }

        $validated = $request->validate([
            'poll_option_id' => ['required', 'integer', 'exists:poll_options,id'],
        ]);

        $optionBelongs = $poll->options()->where('id', $validated['poll_option_id'])->exists();
        if (! $optionBelongs) {
            return back()->with('error', 'Pilihan polling tidak valid.');
        }

        $voterToken = $request->cookie('osis_voter_id') ?: $request->session()->getId();
        $voterHash = hash('sha256', $voterToken.'|'.config('app.key'));

        // Prevent duplicate vote by same session or device cookie
        $alreadyVoted = $request->session()->has("voted_poll_{$poll->id}")
            || PollVote::where('poll_id', $poll->id)
                ->where('voter_hash', $voterHash)
                ->exists();

        if ($alreadyVoted) {
            return back()->with('error', 'Anda sudah memberikan suara pada polling ini.');
        }

        try {
            PollVote::create([
                'poll_id' => $poll->id,
                'poll_option_id' => $validated['poll_option_id'],
                'voter_hash' => $voterHash,
            ]);
        } catch (\Illuminate\Database\UniqueConstraintViolationException) {
            return back()->with('error', 'Anda sudah memberikan suara pada polling ini.');
        }

        $request->session()->put("voted_poll_{$poll->id}", (int) $validated['poll_option_id']);

        return back()
            ->withCookie(cookie('osis_voter_id', $voterToken, 60 * 24 * 90))
            ->with('success', 'Terima kasih! Suara Anda berhasil dicatat.');
    }
}
