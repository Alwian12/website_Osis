<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FinanceDue;
use App\Models\FinanceTransaction;
use App\Models\OfficerProfile;
use App\Models\OrganizationPeriod;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinanceController extends Controller
{
    public function index(Request $request): Response
    {
        $year = (int) $request->input('year', now()->year);
        $month = (int) $request->input('month', now()->month);
        if ($month < 1 || $month > 12) {
            $month = (int) now()->month;
        }

        $query = FinanceTransaction::with(['period:id,name', 'creator:id,name']);

        if ($type = $request->string('type')->toString()) {
            $query->where('type', $type);
        }
        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }
        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('reference_code', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $totalIncome = (int) FinanceTransaction::where('type', 'income')->sum('amount');
        $totalExpense = (int) FinanceTransaction::where('type', 'expense')->sum('amount');
        $balance = $totalIncome - $totalExpense;

        $monthIncome = (int) FinanceTransaction::where('type', 'income')
            ->whereYear('transaction_date', $year)
            ->whereMonth('transaction_date', $month)
            ->sum('amount');
        $monthExpense = (int) FinanceTransaction::where('type', 'expense')
            ->whereYear('transaction_date', $year)
            ->whereMonth('transaction_date', $month)
            ->sum('amount');

        // 6-month trend for chart
        $monthlyChart = collect(range(5, 0))->map(function ($monthsAgo) {
            $dt = Carbon::now()->subMonths($monthsAgo);
            $inc = (int) FinanceTransaction::where('type', 'income')
                ->whereYear('transaction_date', $dt->year)
                ->whereMonth('transaction_date', $dt->month)
                ->sum('amount');
            $exp = (int) FinanceTransaction::where('type', 'expense')
                ->whereYear('transaction_date', $dt->year)
                ->whereMonth('transaction_date', $dt->month)
                ->sum('amount');

            return [
                'month' => $dt->translatedFormat('M Y'),
                'pemasukan' => $inc,
                'pengeluaran' => $exp,
            ];
        })->values();

        // Monthly officer dues (51 active officers in current period)
        $currentPeriodId = OrganizationPeriod::where('is_current', true)->value('id');
        $officers = OfficerProfile::with('division:id,name')
            ->where('is_public', true)
            ->when($currentPeriodId, fn ($q) => $q->where('period_id', $currentPeriodId))
            ->orderBy('sort_order')
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'position_title', 'class_name', 'division_id']);

        $duesMap = FinanceDue::where('year', $year)
            ->where('month', $month)
            ->get()
            ->keyBy('officer_profile_id');

        $duesRows = $officers->map(function ($officer) use ($duesMap) {
            $due = $duesMap->get($officer->id);

            return [
                'officer_profile_id' => $officer->id,
                'full_name' => $officer->full_name,
                'position_title' => $officer->position_title,
                'class_name' => $officer->class_name,
                'division_name' => $officer->division?->name ?? 'Pengurus Inti',
                'status' => $due?->status ?? 'unpaid',
                'amount' => $due?->amount ?? 10000,
                'paid_at' => $due?->paid_at?->toDateString(),
                'notes' => $due?->notes ?? '',
            ];
        })->values();

        $duesSummary = [
            'total_officers' => $duesRows->count(),
            'paid_count' => $duesRows->where('status', 'paid')->count(),
            'unpaid_count' => $duesRows->where('status', 'unpaid')->count(),
            'exempt_count' => $duesRows->where('status', 'exempt')->count(),
            'collected_amount' => (int) $duesRows->where('status', 'paid')->sum('amount'),
        ];

        return Inertia::render('admin/Finance', [
            'transactions' => $query->latest('transaction_date')->latest('id')->paginate(15)->withQueryString(),
            'summary' => [
                'total_income' => $totalIncome,
                'total_expense' => $totalExpense,
                'balance' => $balance,
                'month_income' => $monthIncome,
                'month_expense' => $monthExpense,
            ],
            'monthlyChart' => $monthlyChart,
            'duesRows' => $duesRows,
            'duesSummary' => $duesSummary,
            'duesPeriod' => ['year' => $year, 'month' => $month],
            'periods' => OrganizationPeriod::orderByDesc('start_year')->get(['id', 'name']),
            'incomeCategories' => FinanceTransaction::INCOME_CATEGORIES,
            'expenseCategories' => FinanceTransaction::EXPENSE_CATEGORIES,
            'filters' => $request->only(['type', 'category', 'search', 'tab']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateTransaction($request);

        $receiptPath = null;
        $receiptName = null;
        if ($request->hasFile('receipt')) {
            $file = $request->file('receipt');
            $receiptPath = $file->store('finance_receipts', 'local');
            $receiptName = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', basename($file->getClientOriginalName())) ?: 'nota';
        }

        $tx = FinanceTransaction::create([
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'type' => $validated['type'],
            'category' => $validated['category'],
            'title' => $validated['title'],
            'amount' => (int) $validated['amount'],
            'transaction_date' => $validated['transaction_date'],
            'payment_method' => $validated['payment_method'],
            'reference_code' => $validated['reference_code'] ?? null,
            'description' => $validated['description'] ?? null,
            'receipt_path' => $receiptPath,
            'receipt_name' => $receiptName,
            'created_by' => $request->user()->id,
        ]);

        $label = $tx->type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        ActivityLogger::log('finance.created', "Mencatat {$label} Rp ".number_format($tx->amount, 0, ',', '.')." — {$tx->title}", $tx);

        return back()->with('success', "{$label} kas OSIS berhasil dicatat.");
    }

    public function update(Request $request, FinanceTransaction $financeTransaction): RedirectResponse
    {
        $validated = $this->validateTransaction($request);

        $updateData = [
            'period_id' => ! empty($validated['period_id']) ? $validated['period_id'] : null,
            'type' => $validated['type'],
            'category' => $validated['category'],
            'title' => $validated['title'],
            'amount' => (int) $validated['amount'],
            'transaction_date' => $validated['transaction_date'],
            'payment_method' => $validated['payment_method'],
            'reference_code' => $validated['reference_code'] ?? null,
            'description' => $validated['description'] ?? null,
        ];

        if ($request->hasFile('receipt')) {
            if ($financeTransaction->receipt_path && Storage::disk('local')->exists($financeTransaction->receipt_path)) {
                Storage::disk('local')->delete($financeTransaction->receipt_path);
            }
            $file = $request->file('receipt');
            $updateData['receipt_path'] = $file->store('finance_receipts', 'local');
            $updateData['receipt_name'] = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', basename($file->getClientOriginalName())) ?: 'nota';
        }

        $financeTransaction->update($updateData);

        ActivityLogger::log('finance.updated', "Memperbarui transaksi kas \"{$financeTransaction->title}\" (Rp ".number_format($financeTransaction->amount, 0, ',', '.').')', $financeTransaction);

        return back()->with('success', 'Transaksi kas OSIS berhasil diperbarui.');
    }

    public function destroy(FinanceTransaction $financeTransaction): RedirectResponse
    {
        $title = $financeTransaction->title;
        $financeTransaction->delete();
        ActivityLogger::log('finance.deleted', "Menghapus transaksi kas \"{$title}\"");

        return back()->with('success', 'Transaksi kas OSIS berhasil dihapus.');
    }

    public function downloadReceipt(FinanceTransaction $financeTransaction): StreamedResponse
    {
        if (! $financeTransaction->receipt_path || ! Storage::disk('local')->exists($financeTransaction->receipt_path)) {
            abort(404, 'Bukti nota/kuitansi tidak ditemukan.');
        }

        return Storage::disk('local')->download(
            $financeTransaction->receipt_path,
            $financeTransaction->receipt_name ?: 'bukti-nota'
        );
    }

    public function saveDues(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'year' => ['required', 'integer', 'min:2024', 'max:2035'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'default_amount' => ['required', 'integer', 'min:0', 'max:1000000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.officer_profile_id' => ['required', 'exists:officer_profiles,id'],
            'items.*.status' => ['required', Rule::in(['paid', 'unpaid', 'exempt'])],
            'items.*.amount' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ]);

        $adminId = $request->user()->id;
        $year = (int) $validated['year'];
        $month = (int) $validated['month'];
        $defaultAmount = (int) $validated['default_amount'];

        DB::transaction(function () use ($validated, $adminId, $year, $month, $defaultAmount) {
            $existingDues = FinanceDue::where('year', $year)
                ->where('month', $month)
                ->get()
                ->keyBy('officer_profile_id');

            foreach ($validated['items'] as $item) {
                $amount = isset($item['amount']) ? (int) $item['amount'] : $defaultAmount;
                $existing = $existingDues->get($item['officer_profile_id']);
                $paidAt = null;
                if ($item['status'] === 'paid') {
                    $paidAt = ($existing && $existing->status === 'paid' && $existing->paid_at)
                        ? $existing->paid_at->toDateString()
                        : now()->toDateString();
                }

                FinanceDue::updateOrCreate(
                    [
                        'officer_profile_id' => $item['officer_profile_id'],
                        'year' => $year,
                        'month' => $month,
                    ],
                    [
                        'status' => $item['status'],
                        'amount' => $amount,
                        'paid_at' => $paidAt,
                        'notes' => ! empty($item['notes']) ? $item['notes'] : null,
                        'recorded_by' => $adminId,
                    ]
                );
            }
        });

        ActivityLogger::log('finance.dues_saved', "Memperbarui rekap iuran kas pengurus bulan {$month}/{$year}");

        return back()->with('success', "Rekap iuran kas pengurus bulan {$month}/{$year} berhasil disimpan.");
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $rows = FinanceTransaction::with('creator:id,name')
            ->orderBy('transaction_date')
            ->orderBy('id')
            ->get();

        ActivityLogger::log('finance.exported', 'Mengekspor buku kas OSIS ke CSV');

        $filename = 'laporan-kas-osis-'.now()->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM for Excel Indonesia
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['No', 'Tanggal', 'Jenis', 'Kategori', 'Uraian', 'Metode', 'No. Referensi', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Saldo Berjalan (Rp)', 'Dicatat Oleh']);

            $running = 0;
            foreach ($rows as $idx => $tx) {
                $inc = $tx->type === 'income' ? $tx->amount : 0;
                $exp = $tx->type === 'expense' ? $tx->amount : 0;
                $running += ($inc - $exp);
                $catMap = $tx->type === 'income' ? FinanceTransaction::INCOME_CATEGORIES : FinanceTransaction::EXPENSE_CATEGORIES;

                fputcsv($out, \App\Support\CsvSanitizer::row([
                    $idx + 1,
                    $tx->transaction_date?->format('Y-m-d') ?? '',
                    $tx->type === 'income' ? 'Pemasukan' : 'Pengeluaran',
                    $catMap[$tx->category] ?? $tx->category,
                    $tx->title,
                    strtoupper($tx->payment_method),
                    $tx->reference_code ?? '-',
                    $inc,
                    $exp,
                    $running,
                    $tx->creator?->name ?? 'Bendahara',
                ]));
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function validateTransaction(Request $request): array
    {
        $type = $request->input('type', 'income');
        $validCats = array_keys(
            $type === 'expense' ? FinanceTransaction::EXPENSE_CATEGORIES : FinanceTransaction::INCOME_CATEGORIES
        );

        return $request->validate([
            'period_id' => ['nullable', 'exists:organization_periods,id'],
            'type' => ['required', Rule::in(['income', 'expense'])],
            'category' => ['required', Rule::in($validCats)],
            'title' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'integer', 'min:100', 'max:500000000'],
            'transaction_date' => ['required', 'date'],
            'payment_method' => ['required', Rule::in(['cash', 'transfer', 'other'])],
            'reference_code' => ['nullable', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:2000'],
            'receipt' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:15360'],
        ]);
    }
}
