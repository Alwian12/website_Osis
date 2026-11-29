<?php

namespace App\Http\Controllers\PublicPortal;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Participant;
use App\Models\SchoolClass;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ParticipantPublicController extends Controller
{
    public function index(Request $request): Response
    {
        $publishedCompetitions = Competition::published()
            ->whereHas('event', fn ($q) => $q->visiblePublicly())
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'competition_type', 'max_entries_per_class']);

        $query = Participant::publiclyVisible()
            ->whereIn('competition_id', $publishedCompetitions->pluck('id'))
            ->with(['competition:id,name,slug,competition_type,event_id', 'competition.event:id,name']);

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('class', 'like', "%{$search}%")
                    ->orWhere('team_name', 'like', "%{$search}%");
            });
        }

        if ($competitionId = $request->integer('competition_id')) {
            $query->where('competition_id', $competitionId);
        }

        $lastUpdated = Participant::publiclyVisible()->max('updated_at');

        // Strictly select ONLY public-safe columns
        $participants = $query
            ->select(['id', 'competition_id', 'full_name', 'class', 'team_name', 'updated_at'])
            ->orderBy('competition_id')
            ->orderBy('class')
            ->orderBy('full_name')
            ->paginate(20)
            ->withQueryString();

        // Build public per-class recap so students & ketua kelas can see which classes have registered
        $schoolClasses = SchoolClass::active()
            ->orderByRaw("CASE grade WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('major')
            ->orderBy('name')
            ->get(['id', 'name', 'grade', 'major']);

        $allPublicEntries = Participant::publiclyVisible()
            ->whereIn('competition_id', $publishedCompetitions->pluck('id'))
            ->get(['id', 'competition_id', 'school_class_id', 'full_name', 'class', 'team_name']);

        $grouped = $allPublicEntries->groupBy(function ($p) {
            $classKey = $p->school_class_id ? 'id:'.$p->school_class_id : 'name:'.mb_strtolower(trim($p->class));

            return $p->competition_id.'|'.$classKey;
        });

        $classRecap = $schoolClasses->map(function ($cls) use ($publishedCompetitions, $grouped) {
            $cells = [];
            $registeredCount = 0;

            foreach ($publishedCompetitions as $comp) {
                $byId = $grouped->get($comp->id.'|id:'.$cls->id, collect());
                $byName = $grouped->get($comp->id.'|name:'.mb_strtolower(trim($cls->name)), collect());
                $entries = $byId->merge($byName)->unique('id')->values();
                $count = $entries->count();

                if ($count > 0) {
                    $registeredCount++;
                }

                $cells[$comp->id] = [
                    'count' => $count,
                    'max' => max(1, (int) $comp->max_entries_per_class),
                    'teams' => $entries->map(fn ($e) => $e->team_name ?: $e->full_name)->all(),
                ];
            }

            return [
                'id' => $cls->id,
                'name' => $cls->name,
                'grade' => $cls->grade,
                'major' => $cls->major,
                'registered_competitions_count' => $registeredCount,
                'cells' => $cells,
            ];
        });

        return Inertia::render('public/Participants', [
            'participants' => $participants,
            'competitions' => $publishedCompetitions,
            'classRecap' => $classRecap,
            'lastUpdated' => $lastUpdated,
            'filters' => $request->only(['search', 'competition_id']),
        ]);
    }
}
