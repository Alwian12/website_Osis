<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Competition;
use App\Models\Participant;
use App\Models\SchoolClass;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer as XlsxWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ClassMatrixController extends Controller
{
    public function index(Request $request): Response
    {
        $grade = $request->string('grade')->toString();
        $major = $request->string('major')->toString();
        $statusFilter = $request->string('status')->toString();
        $competitionId = $request->integer('competition_id');

        $allClasses = SchoolClass::active()
            ->orderByRaw("CASE grade WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('major')
            ->orderBy('name')
            ->get();

        $majors = $allClasses->pluck('major')->filter()->unique()->values();

        $filteredClasses = $allClasses
            ->when($grade, fn ($c) => $c->where('grade', $grade))
            ->when($major, fn ($c) => $c->where('major', $major))
            ->values();

        $competitions = Competition::with('event:id,name')
            ->where('publication_status', '!=', 'archived')
            ->when($competitionId, fn ($q) => $q->where('id', $competitionId))
            ->orderBy('name')
            ->get(['id', 'event_id', 'name', 'competition_type', 'quota', 'max_entries_per_class']);

        $allActiveCompetitions = Competition::where('publication_status', '!=', 'archived')
            ->orderBy('name')
            ->get(['id', 'name', 'competition_type', 'max_entries_per_class']);

        $participants = Participant::whereIn('competition_id', $competitions->pluck('id'))
            ->where('verification_status', '!=', 'rejected')
            ->get([
                'id',
                'competition_id',
                'school_class_id',
                'registration_number',
                'full_name',
                'class',
                'team_name',
                'members',
                'verification_status',
                'public_visibility',
            ]);

        $grouped = $participants->groupBy(function ($p) {
            $classKey = $p->school_class_id ? 'id:'.$p->school_class_id : 'name:'.mb_strtolower(trim($p->class));

            return $p->competition_id.'|'.$classKey;
        });

        $rows = $filteredClasses->map(function ($cls) use ($competitions, $grouped) {
            $cells = [];
            $registeredCompetitionsCount = 0;

            foreach ($competitions as $comp) {
                $byId = $grouped->get($comp->id.'|id:'.$cls->id, collect());
                $byName = $grouped->get($comp->id.'|name:'.mb_strtolower(trim($cls->name)), collect());
                $entries = $byId->merge($byName)->unique('id')->values();
                $count = $entries->count();

                if ($count > 0) {
                    $registeredCompetitionsCount++;
                }

                $max = max(1, (int) $comp->max_entries_per_class);
                $cellStatus = $count === 0 ? 'empty' : ($count >= $max ? 'full' : 'partial');

                $cells[$comp->id] = [
                    'count' => $count,
                    'max' => $max,
                    'status' => $cellStatus,
                    'entries' => $entries->map(fn ($e) => [
                        'id' => $e->id,
                        'registration_number' => $e->registration_number,
                        'full_name' => $e->full_name,
                        'team_name' => $e->team_name,
                        'members' => $e->members,
                        'verification_status' => $e->verification_status,
                        'public_visibility' => $e->public_visibility,
                    ])->all(),
                ];
            }

            return [
                'id' => $cls->id,
                'name' => $cls->name,
                'grade' => $cls->grade,
                'major' => $cls->major,
                'registered_competitions_count' => $registeredCompetitionsCount,
                'total_competitions' => $competitions->count(),
                'cells' => $cells,
            ];
        });

        if ($statusFilter === 'unregistered') {
            $rows = $rows->filter(fn ($r) => $r['registered_competitions_count'] === 0)->values();
        } elseif ($statusFilter === 'incomplete') {
            $rows = $rows->filter(fn ($r) => $r['registered_competitions_count'] < $r['total_competitions'])->values();
        } elseif ($statusFilter === 'registered') {
            $rows = $rows->filter(fn ($r) => $r['registered_competitions_count'] > 0)->values();
        }

        $totalClasses = $filteredClasses->count();
        $classesWithAny = $filteredClasses->filter(function ($cls) use ($competitions, $grouped) {
            foreach ($competitions as $comp) {
                $byId = $grouped->get($comp->id.'|id:'.$cls->id, collect());
                $byName = $grouped->get($comp->id.'|name:'.mb_strtolower(trim($cls->name)), collect());
                if ($byId->isNotEmpty() || $byName->isNotEmpty()) {
                    return true;
                }
            }

            return false;
        })->count();

        return Inertia::render('admin/ClassMatrix', [
            'rows' => $rows,
            'competitions' => $competitions,
            'allCompetitions' => $allActiveCompetitions,
            'allClasses' => $allClasses,
            'majors' => $majors,
            'summary' => [
                'total_classes' => $totalClasses,
                'registered_classes' => $classesWithAny,
                'unregistered_classes' => max(0, $totalClasses - $classesWithAny),
            ],
            'filters' => $request->only(['grade', 'major', 'status', 'competition_id']),
        ]);
    }

    public function quickRegister(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'competition_id' => ['required', 'exists:competitions,id'],
            'school_class_id' => ['required', 'exists:school_classes,id'],
            'auto_publish' => ['boolean'],
            'entries' => ['required', 'array', 'min:1', 'max:5'],
            'entries.*.full_name' => ['required', 'string', 'max:255'],
            'entries.*.team_name' => ['nullable', 'string', 'max:255'],
            'entries.*.members' => ['nullable', 'string', 'max:1000'],
        ]);

        $competition = Competition::with('latestRegistrationPeriod')->findOrFail($validated['competition_id']);
        $schoolClass = SchoolClass::findOrFail($validated['school_class_id']);

        $existingForClass = Participant::where('competition_id', $competition->id)
            ->where(function ($q) use ($schoolClass) {
                $q->where('school_class_id', $schoolClass->id)
                    ->orWhereRaw('LOWER(class) = ?', [mb_strtolower($schoolClass->name)]);
            })
            ->where('verification_status', '!=', 'rejected')
            ->count();

        $maxPerClass = max(1, (int) $competition->max_entries_per_class);
        $incomingCount = count($validated['entries']);

        if (($existingForClass + $incomingCount) > $maxPerClass) {
            throw ValidationException::withMessages([
                'entries' => "Kelas {$schoolClass->name} maksimal hanya boleh {$maxPerClass} tim/perwakilan pada lomba {$competition->name} (saat ini sudah {$existingForClass}).",
            ]);
        }

        $effectiveQuota = $competition->latestRegistrationPeriod?->quota ?? $competition->quota;
        $totalCompCount = Participant::where('competition_id', $competition->id)
            ->where('verification_status', '!=', 'rejected')
            ->count();

        if (($totalCompCount + $incomingCount) > $effectiveQuota) {
            throw ValidationException::withMessages([
                'entries' => "Kuota lomba {$competition->name} tidak mencukupi ({$totalCompCount}/{$effectiveQuota}).",
            ]);
        }

        $autoPublish = (bool) ($validated['auto_publish'] ?? true);

        DB::transaction(function () use ($request, $validated, $competition, $schoolClass, $autoPublish) {
            $year = Carbon::now()->format('Y');
            $baseId = (Participant::withTrashed()->max('id') ?? 0);

            foreach ($validated['entries'] as $idx => $entry) {
                $regNumber = sprintf('REG-%s-%04d', $year, $baseId + $idx + 1);
                $teamName = trim((string) ($entry['team_name'] ?? ''));

                if ($competition->competition_type === 'team' && $teamName === '') {
                    $teamIndex = $idx + 1;
                    $teamName = "{$schoolClass->name} Tim {$teamIndex}";
                }

                $p = Participant::create([
                    'competition_id' => $competition->id,
                    'school_class_id' => $schoolClass->id,
                    'registration_number' => $regNumber,
                    'full_name' => trim($entry['full_name']),
                    'class' => $schoolClass->name,
                    'team_name' => $teamName !== '' ? $teamName : null,
                    'members' => ! empty($entry['members']) ? trim($entry['members']) : null,
                    'verification_status' => $autoPublish ? 'accepted' : 'pending_verification',
                    'public_visibility' => $autoPublish,
                    'registered_at' => Carbon::now(),
                    'status_updated_at' => Carbon::now(),
                    'status_updated_by' => $request->user()->id,
                    'created_by' => $request->user()->id,
                ]);

                ActivityLogger::log(
                    'participant.created',
                    "Mendaftarkan kelas {$schoolClass->name} ({$p->full_name}".($p->team_name ? " / {$p->team_name}" : '').") ke {$competition->name}",
                    $p
                );
            }
        });

        return back()->with('success', "{$incomingCount} perwakilan kelas {$schoolClass->name} berhasil didaftarkan ke {$competition->name}.");
    }

    public function storeClass(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:60', 'unique:school_classes,name'],
            'grade' => ['required', 'in:X,XI,XII'],
            'major' => ['nullable', 'string', 'max:40'],
        ]);

        $cls = SchoolClass::create([
            'name' => trim($validated['name']),
            'grade' => $validated['grade'],
            'major' => $validated['major'] ? strtoupper(trim($validated['major'])) : null,
            'is_active' => true,
        ]);

        ActivityLogger::log('class.created', "Menambahkan master kelas \"{$cls->name}\"", $cls);

        return back()->with('success', "Kelas {$cls->name} berhasil ditambahkan.");
    }

    public function updateClass(Request $request, SchoolClass $schoolClass): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:60', 'unique:school_classes,name,'.$schoolClass->id],
            'grade' => ['required', 'in:X,XI,XII'],
            'major' => ['nullable', 'string', 'max:40'],
        ]);

        DB::transaction(function () use ($schoolClass, $validated) {
            $old = $schoolClass->only(['name', 'grade', 'major']);
            $newName = trim($validated['name']);

            $schoolClass->update([
                'name' => $newName,
                'grade' => $validated['grade'],
                'major' => $validated['major'] ? strtoupper(trim($validated['major'])) : null,
            ]);

            if ($old['name'] !== $newName) {
                Participant::where('school_class_id', $schoolClass->id)->update(['class' => $newName]);
            }

            ActivityLogger::log(
                'class.updated',
                "Memperbarui master kelas \"{$old['name']}\" menjadi \"{$newName}\"",
                $schoolClass,
                $old,
                $schoolClass->only(['name', 'grade', 'major'])
            );
        });

        return back()->with('success', "Kelas {$schoolClass->name} berhasil diperbarui.");
    }

    public function destroyClass(SchoolClass $schoolClass): RedirectResponse
    {
        $name = $schoolClass->name;
        $schoolClass->delete();
        ActivityLogger::log('class.deleted', "Menghapus master kelas \"{$name}\"", $schoolClass);

        return back()->with('success', "Kelas {$name} dihapus.");
    }

    public function exportMatrix(Request $request): StreamedResponse
    {
        $classes = SchoolClass::active()
            ->orderByRaw("CASE grade WHEN 'X' THEN 1 WHEN 'XI' THEN 2 WHEN 'XII' THEN 3 ELSE 4 END")
            ->orderBy('major')
            ->orderBy('name')
            ->get();

        $competitions = Competition::where('publication_status', '!=', 'archived')
            ->orderBy('name')
            ->get(['id', 'name', 'max_entries_per_class']);

        $participants = Participant::whereIn('competition_id', $competitions->pluck('id'))
            ->where('verification_status', '!=', 'rejected')
            ->get(['id', 'competition_id', 'school_class_id', 'class', 'full_name', 'team_name']);

        $grouped = $participants->groupBy(function ($p) {
            $classKey = $p->school_class_id ? 'id:'.$p->school_class_id : 'name:'.mb_strtolower(trim($p->class));

            return $p->competition_id.'|'.$classKey;
        });

        ActivityLogger::log('report.exported', 'Mengekspor rekap matriks pendaftaran per kelas (XLSX)');

        $headers = array_merge(
            ['No', 'Kelas', 'Tingkat', 'Jurusan', 'Status'],
            $competitions->pluck('name')->all()
        );

        $rows = [];
        foreach ($classes as $idx => $cls) {
            $compValues = [];
            $registeredCount = 0;

            foreach ($competitions as $comp) {
                $byId = $grouped->get($comp->id.'|id:'.$cls->id, collect());
                $byName = $grouped->get($comp->id.'|name:'.mb_strtolower(trim($cls->name)), collect());
                $entries = $byId->merge($byName)->unique('id')->values();

                if ($entries->isEmpty()) {
                    $compValues[] = 'Belum Daftar';
                } else {
                    $registeredCount++;
                    $labels = $entries->map(fn ($e) => $e->team_name ?: $e->full_name)->implode('; ');
                    $compValues[] = "{$entries->count()}/{$comp->max_entries_per_class} ({$labels})";
                }
            }

            $rows[] = array_merge([
                $idx + 1,
                $cls->name,
                $cls->grade,
                $cls->major ?? '-',
                $registeredCount === 0 ? 'Belum Daftar' : "{$registeredCount}/{$competitions->count()} Lomba",
            ], $compValues);
        }

        $filename = 'matriks_kelas_osis_'.Carbon::now()->format('Ymd_His').'.xlsx';

        return response()->streamDownload(function () use ($headers, $rows) {
            $baseTemp = tempnam(sys_get_temp_dir(), 'osis_matrix_');
            $tempFile = $baseTemp.'.xlsx';
            @unlink($baseTemp);
            try {
                $writer = new XlsxWriter();
                $writer->openToFile($tempFile);
                $writer->addRow(Row::fromValues($headers));
                foreach ($rows as $r) {
                    $writer->addRow(Row::fromValues(\App\Support\CsvSanitizer::row($r)));
                }
                $writer->close();

                readfile($tempFile);
            } finally {
                @unlink($tempFile);
            }
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
