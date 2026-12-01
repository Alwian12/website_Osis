import React, { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Plus,
    Pencil,
    Trash2,
    Download,
    Printer,
    Search,
    CheckCircle2,
    Users,
    Receipt,
    FileSpreadsheet,
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
} from 'recharts';
import AdminLayout from '@/layouts/AdminLayout';
import {
    Button,
    Card,
    ConfirmDialog,
    EmptyState,
    FieldError,
    Input,
    Label,
    Modal,
    Pagination,
    Select,
    Textarea,
} from '@/components/ui/primitives';
import { Paginated, SharedPageProps } from '@/types';
import { hasPermission } from '@/lib/permissions';
import { formatDate } from '@/lib/utils';

interface TransactionItem {
    id: number;
    period_id?: number | null;
    type: 'income' | 'expense';
    category: string;
    title: string;
    amount: number;
    transaction_date: string;
    payment_method: 'cash' | 'transfer' | 'other';
    reference_code?: string | null;
    description?: string | null;
    receipt_path?: string | null;
    receipt_name?: string | null;
    period?: { id: number; name: string } | null;
    creator?: { id: number; name: string } | null;
}

interface DueRow {
    officer_profile_id: number;
    full_name: string;
    position_title: string;
    class_name?: string | null;
    division_name: string;
    status: 'paid' | 'unpaid' | 'exempt';
    amount: number;
    paid_at?: string | null;
    notes: string;
}

const MONTHS = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' },
];

const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);

export default function AdminFinance({
    transactions,
    summary,
    monthlyChart,
    duesRows,
    duesSummary,
    duesPeriod,
    periods,
    incomeCategories,
    expenseCategories,
    filters,
}: {
    transactions: Paginated<TransactionItem>;
    summary: {
        total_income: number;
        total_expense: number;
        balance: number;
        month_income: number;
        month_expense: number;
    };
    monthlyChart: Array<{ month: string; pemasukan: number; pengeluaran: number }>;
    duesRows: DueRow[];
    duesSummary: {
        total_officers: number;
        paid_count: number;
        unpaid_count: number;
        exempt_count: number;
        collected_amount: number;
    };
    duesPeriod: { year: number; month: number };
    periods: Array<{ id: number; name: string }>;
    incomeCategories: Record<string, string>;
    expenseCategories: Record<string, string>;
    filters: { type?: string; category?: string; search?: string; tab?: string };
}) {
    const { props } = usePage<SharedPageProps>();
    const admin = props.auth?.admin;
    const portalBase = `/${admin?.portal_prefix || 'admin'}`;
    const canManage = hasPermission(admin, 'finance.manage');

    const [activeTab, setActiveTab] = useState<'ledger' | 'dues'>(filters.tab === 'dues' ? 'dues' : 'ledger');
    const [search, setSearch] = useState(filters.search || '');
    const [typeFilter, setTypeFilter] = useState(filters.type || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<TransactionItem | null>(null);
    const [deleting, setDeleting] = useState<TransactionItem | null>(null);

    // Dues state
    const [duesSearch, setDuesSearch] = useState('');
    const [defaultAmount, setDefaultAmount] = useState(10000);
    const [duesDraft, setDuesDraft] = useState<DueRow[]>(duesRows);
    const [savingDues, setSavingDues] = useState(false);

    React.useEffect(() => {
        setDuesDraft(duesRows);
    }, [duesRows]);

    const form = useForm<{
        period_id: string;
        type: 'income' | 'expense';
        category: string;
        title: string;
        amount: string;
        transaction_date: string;
        payment_method: 'cash' | 'transfer' | 'other';
        reference_code: string;
        description: string;
        receipt: File | null;
    }>({
        period_id: periods[0] ? String(periods[0].id) : '',
        type: 'income',
        category: 'iuran_kas',
        title: '',
        amount: '',
        transaction_date: new Date().toISOString().slice(0, 10),
        payment_method: 'cash',
        reference_code: '',
        description: '',
        receipt: null,
    });

    const activeCategoryOptions = form.data.type === 'expense' ? expenseCategories : incomeCategories;

    const openCreate = (presetType: 'income' | 'expense' = 'income') => {
        setEditing(null);
        form.setData({
            period_id: periods[0] ? String(periods[0].id) : '',
            type: presetType,
            category: presetType === 'income' ? 'iuran_kas' : 'kegiatan',
            title: '',
            amount: '',
            transaction_date: new Date().toISOString().slice(0, 10),
            payment_method: 'cash',
            reference_code: '',
            description: '',
            receipt: null,
        });
        setModalOpen(true);
    };

    const openEdit = (tx: TransactionItem) => {
        setEditing(tx);
        form.setData({
            period_id: tx.period_id ? String(tx.period_id) : '',
            type: tx.type,
            category: tx.category,
            title: tx.title,
            amount: String(tx.amount),
            transaction_date: tx.transaction_date ? tx.transaction_date.slice(0, 10) : new Date().toISOString().slice(0, 10),
            payment_method: tx.payment_method || 'cash',
            reference_code: tx.reference_code || '',
            description: tx.description || '',
            receipt: null,
        });
        setModalOpen(true);
    };

    const submitTx = (e: React.FormEvent) => {
        e.preventDefault();
        const url = editing ? `${portalBase}/keuangan/${editing.id}` : `${portalBase}/keuangan`;
        form.post(url, {
            forceFormData: true,
            onSuccess: () => setModalOpen(false),
        });
    };

    const applyFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            `${portalBase}/keuangan`,
            { search, type: typeFilter, year: duesPeriod.year, month: duesPeriod.month, tab: 'ledger' },
            { preserveState: true }
        );
    };

    const changeDuesPeriod = (year: number, month: number) => {
        router.get(`${portalBase}/keuangan`, { year, month, tab: 'dues' }, { preserveState: true });
    };

    const updateDueRow = (officerId: number, patch: Partial<DueRow>) => {
        setDuesDraft((prev) =>
            prev.map((row) => (row.officer_profile_id === officerId ? { ...row, ...patch } : row))
        );
    };

    const markAllDues = (status: 'paid' | 'unpaid') => {
        setDuesDraft((prev) =>
            prev.map((row) => ({
                ...row,
                status,
                amount: row.amount || defaultAmount,
            }))
        );
    };

    const submitDues = () => {
        setSavingDues(true);
        router.post(
            `${portalBase}/keuangan/iuran`,
            {
                year: duesPeriod.year,
                month: duesPeriod.month,
                default_amount: defaultAmount,
                items: duesDraft.map((r) => ({
                    officer_profile_id: r.officer_profile_id,
                    status: r.status,
                    amount: Number(r.amount) || defaultAmount,
                    notes: r.notes || '',
                })),
            },
            {
                onFinish: () => setSavingDues(false),
            }
        );
    };

    const filteredDues = useMemo(() => {
        const q = duesSearch.trim().toLowerCase();
        if (!q) return duesDraft;
        return duesDraft.filter(
            (r) =>
                r.full_name.toLowerCase().includes(q) ||
                r.position_title.toLowerCase().includes(q) ||
                r.division_name.toLowerCase().includes(q)
        );
    }, [duesDraft, duesSearch]);

    const currentMonthLabel = MONTHS.find((m) => m.value === duesPeriod.month)?.label || String(duesPeriod.month);

    return (
        <AdminLayout
            title="Keuangan & Kas OSIS"
            breadcrumb="Keuangan & Kas"
            actions={
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <a
                        href={`${portalBase}/keuangan/ekspor`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                        Ekspor CSV
                    </a>
                    <Button size="sm" variant="outline" onClick={() => window.print()}>
                        <Printer className="h-3.5 w-3.5" /> Cetak Laporan
                    </Button>
                    {canManage && (
                        <Button size="sm" onClick={() => openCreate('income')}>
                            <Plus className="h-4 w-4" /> Catat Transaksi
                        </Button>
                    )}
                </div>
            }
        >
            <Head title="Keuangan & Kas OSIS" />

            {/* Kop Surat Resmi saat Cetak / PDF */}
            <div className="mb-6 hidden border-b-2 border-slate-900 pb-4 text-center print:block">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-600">
                    Organisasi Siswa Intra Sekolah (OSIS)
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold uppercase text-slate-900">
                    SMK Negeri 1 Air Putih — Laporan Pertanggungjawaban Kas OSIS
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                    Periode Cetak: {currentMonthLabel} {duesPeriod.year} • Saldo Akhir: {formatRupiah(summary.balance)}
                </p>
            </div>

            {/* Notice Transparansi untuk Anggota / Pengawas (Read-Only) */}
            {!canManage && (
                <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 print:hidden">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                        <strong>Mode Transparansi Kas OSIS:</strong> Seluruh pengurus OSIS dapat memeriksa saldo kas,
                        rincian pemasukan/pengeluaran, bukti nota, dan status iuran bulanan secara terbuka. Pencatatan
                        &amp; perubahan transaksi dikelola khusus oleh Bendahara OSIS.
                    </span>
                </div>
            )}

            {/* KPI Summary Cards */}
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Saldo Kas OSIS</span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-[#F4C430]">
                            <Wallet className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-3 tabular-nums text-2xl font-extrabold text-slate-900">{formatRupiah(summary.balance)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">Akumulasi bersih seluruh kas tercatat</p>
                </Card>

                <Card className="p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pemasukan</span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                            <TrendingUp className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-3 tabular-nums text-2xl font-extrabold text-emerald-700">{formatRupiah(summary.total_income)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        Bulan {currentMonthLabel}: {formatRupiah(summary.month_income)}
                    </p>
                </Card>

                <Card className="p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pengeluaran</span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                            <TrendingDown className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-3 tabular-nums text-2xl font-extrabold text-rose-700">{formatRupiah(summary.total_expense)}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        Bulan {currentMonthLabel}: {formatRupiah(summary.month_expense)}
                    </p>
                </Card>

                <Card className="p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Iuran {currentMonthLabel}
                        </span>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                            <Users className="h-4 w-4" />
                        </div>
                    </div>
                    <p className="mt-3 tabular-nums text-2xl font-extrabold text-slate-900">
                        {duesSummary.paid_count} / {duesSummary.total_officers}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        Terkumpul {formatRupiah(duesSummary.collected_amount)}
                    </p>
                </Card>
            </div>

            {/* 6-Month Cashflow Chart */}
            <Card className="mb-6 p-5 print:hidden">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h2 className="text-sm font-bold text-slate-900">Arus Kas OSIS (6 Bulan Terakhir)</h2>
                        <p className="text-xs text-slate-500">Perbandingan total pemasukan dan pengeluaran per bulan</p>
                    </div>
                    {canManage && (
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => openCreate('income')}>
                                + Pemasukan
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => openCreate('expense')}>
                                - Pengeluaran
                            </Button>
                        </div>
                    )}
                </div>
                <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={monthlyChart}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                            <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                            <Tooltip formatter={(v: number) => formatRupiah(Number(v))} />
                            <Bar dataKey="pemasukan" name="Pemasukan" fill="#059669" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#E11D48" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            {/* Tabs Switcher */}
            <div className="mb-4 flex gap-2 border-b border-slate-200 pb-2 print:hidden">
                <button
                    type="button"
                    onClick={() => setActiveTab('ledger')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'ledger'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Receipt className="h-3.5 w-3.5" /> Buku Kas Umum
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('dues')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'dues'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Iuran Kas Pengurus ({duesSummary.paid_count}/{duesSummary.total_officers})
                </button>
            </div>

            {activeTab === 'ledger' ? (
                <>
                    <Card className="mb-4 p-4 print:hidden">
                        <form onSubmit={applyFilter} className="flex flex-wrap gap-3">
                            <div className="relative min-w-[220px] flex-1">
                                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari uraian transaksi, no. nota, atau keterangan..."
                                    className="pl-9"
                                />
                            </div>
                            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-44">
                                <option value="">Semua Jenis</option>
                                <option value="income">Pemasukan</option>
                                <option value="expense">Pengeluaran</option>
                            </Select>
                            <Button type="submit" variant="secondary">
                                Filter
                            </Button>
                        </form>
                    </Card>

                    {transactions.data.length === 0 ? (
                        <EmptyState
                            title="Belum ada transaksi kas tercatat"
                            description="Bendahara dapat mulai mencatat pemasukan uang kas, dana sekolah, serta pengeluaran kegiatan lengkap dengan foto nota."
                        />
                    ) : (
                        <Card className="overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                                        <tr>
                                            <th className="px-4 py-3">Tanggal</th>
                                            <th className="px-4 py-3">Jenis &amp; Kategori</th>
                                            <th className="px-4 py-3">Uraian</th>
                                            <th className="px-4 py-3 text-right">Nominal</th>
                                            <th className="px-4 py-3 text-right print:hidden">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-200">
                                        {transactions.data.map((tx) => {
                                            const catMap = tx.type === 'income' ? incomeCategories : expenseCategories;
                                            return (
                                                <tr key={tx.id} className="hover:bg-slate-50/70">
                                                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                                                        {formatDate(tx.transaction_date)}
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                                tx.type === 'income'
                                                                    ? 'bg-emerald-100 text-emerald-800'
                                                                    : 'bg-rose-100 text-rose-800'
                                                            }`}
                                                        >
                                                            {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                                                        </span>
                                                        <p className="mt-1 text-xs font-medium text-slate-700">
                                                            {catMap[tx.category] || tx.category}
                                                        </p>
                                                    </td>
                                                    <td className="px-4 py-3.5">
                                                        <p className="font-bold text-slate-900">{tx.title}</p>
                                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                                            {tx.reference_code ? `Ref: ${tx.reference_code} • ` : ''}
                                                            {tx.payment_method.toUpperCase()}
                                                            {tx.creator?.name ? ` • Oleh ${tx.creator.name}` : ''}
                                                        </p>
                                                        {tx.description && (
                                                            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{tx.description}</p>
                                                        )}
                                                    </td>
                                                    <td
                                                        className={`whitespace-nowrap px-4 py-3.5 text-right font-mono text-sm font-bold ${
                                                            tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                                                        }`}
                                                    >
                                                        {tx.type === 'income' ? '+' : '-'} {formatRupiah(tx.amount)}
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-3.5 text-right print:hidden">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            {tx.receipt_path && (
                                                                <a
                                                                    href={`${portalBase}/keuangan/${tx.id}/nota`}
                                                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                                >
                                                                    <Download className="h-3.5 w-3.5" /> Nota
                                                                </a>
                                                            )}
                                                            {canManage && (
                                                                <>
                                                                    <Button size="sm" variant="outline" onClick={() => openEdit(tx)}>
                                                                        <Pencil className="h-3.5 w-3.5" />
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        className="text-rose-600 hover:bg-rose-50"
                                                                        onClick={() => setDeleting(tx)}
                                                                    >
                                                                        <Trash2 className="h-3.5 w-3.5" />
                                                                    </Button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    )}

                    <Pagination links={transactions.links} />
                </>
            ) : (
                <Card className="p-5">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                        <div className="flex flex-wrap items-end gap-3">
                            <div>
                                <Label>Bulan</Label>
                                <Select
                                    value={String(duesPeriod.month)}
                                    onChange={(e) => changeDuesPeriod(duesPeriod.year, Number(e.target.value))}
                                    className="w-40"
                                >
                                    {MONTHS.map((m) => (
                                        <option key={m.value} value={m.value}>
                                            {m.label}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                            <div>
                                <Label>Tahun</Label>
                                <Select
                                    value={String(duesPeriod.year)}
                                    onChange={(e) => changeDuesPeriod(Number(e.target.value), duesPeriod.month)}
                                    className="w-28"
                                >
                                    {[2025, 2026, 2027, 2028].map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                            {canManage && (
                                <div>
                                    <Label>Nominal Iuran (Rp)</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step={1000}
                                        value={defaultAmount}
                                        onChange={(e) => setDefaultAmount(Number(e.target.value) || 0)}
                                        className="w-36"
                                    />
                                </div>
                            )}
                            <div className="min-w-[200px]">
                                <Label>Cari Pengurus</Label>
                                <Input
                                    value={duesSearch}
                                    onChange={(e) => setDuesSearch(e.target.value)}
                                    placeholder="Nama / Sekbid..."
                                />
                            </div>
                        </div>

                        {canManage && (
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" onClick={() => markAllDues('paid')}>
                                    Tandai Semua Lunas
                                </Button>
                                <Button size="sm" onClick={submitDues} disabled={savingDues}>
                                    {savingDues ? 'Menyimpan...' : 'Simpan Rekap Iuran'}
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-600">
                                <tr>
                                    <th className="px-3 py-2.5">No</th>
                                    <th className="px-3 py-2.5">Nama Pengurus</th>
                                    <th className="px-3 py-2.5">Jabatan / Divisi</th>
                                    <th className="px-3 py-2.5">Status</th>
                                    <th className="px-3 py-2.5">Nominal (Rp)</th>
                                    <th className="px-3 py-2.5">Catatan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {filteredDues.map((row, idx) => (
                                    <tr key={row.officer_profile_id} className="hover:bg-slate-50">
                                        <td className="px-3 py-2.5 font-mono text-slate-400">{idx + 1}</td>
                                        <td className="px-3 py-2.5 font-bold text-slate-900">
                                            {row.full_name}
                                            {row.class_name && (
                                                <span className="ml-1.5 font-normal text-slate-500">({row.class_name})</span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5 text-slate-600">
                                            {row.position_title}
                                            <span className="block text-[10px] text-slate-400">{row.division_name}</span>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            {canManage ? (
                                                <div className="inline-flex gap-1">
                                                    {(['paid', 'unpaid', 'exempt'] as const).map((st) => (
                                                        <button
                                                            key={st}
                                                            type="button"
                                                            onClick={() => updateDueRow(row.officer_profile_id, { status: st })}
                                                            className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase transition ${
                                                                row.status === st
                                                                    ? st === 'paid'
                                                                        ? 'bg-emerald-600 text-white'
                                                                        : st === 'unpaid'
                                                                          ? 'bg-rose-600 text-white'
                                                                          : 'bg-slate-700 text-white'
                                                                    : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                                                            }`}
                                                        >
                                                            {st === 'paid' ? 'Lunas' : st === 'unpaid' ? 'Belum' : 'Bebas'}
                                                        </button>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                        row.status === 'paid'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : row.status === 'unpaid'
                                                              ? 'bg-rose-100 text-rose-800'
                                                              : 'bg-slate-100 text-slate-700'
                                                    }`}
                                                >
                                                    {row.status === 'paid' ? 'Lunas' : row.status === 'unpaid' ? 'Belum' : 'Bebas'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            {canManage ? (
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    step={1000}
                                                    value={row.amount}
                                                    onChange={(e) =>
                                                        updateDueRow(row.officer_profile_id, {
                                                            amount: Number(e.target.value) || 0,
                                                        })
                                                    }
                                                    className="h-8 w-28 text-xs"
                                                />
                                            ) : (
                                                <span className="font-mono font-semibold text-slate-700">
                                                    {formatRupiah(row.amount)}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2.5">
                                            {canManage ? (
                                                <Input
                                                    value={row.notes}
                                                    onChange={(e) =>
                                                        updateDueRow(row.officer_profile_id, { notes: e.target.value })
                                                    }
                                                    placeholder="Opsional..."
                                                    className="h-8 text-xs"
                                                />
                                            ) : (
                                                <span className="text-slate-500">{row.notes || '-'}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {/* Modal Tambah / Edit Transaksi */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? 'Edit Transaksi Kas OSIS' : 'Catat Transaksi Kas Baru'}
                maxWidth="max-w-xl"
            >
                <form onSubmit={submitTx} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Jenis Transaksi</Label>
                            <Select
                                value={form.data.type}
                                onChange={(e) => {
                                    const nextType = e.target.value as 'income' | 'expense';
                                    form.setData({
                                        ...form.data,
                                        type: nextType,
                                        category: nextType === 'income' ? 'iuran_kas' : 'kegiatan',
                                    });
                                }}
                            >
                                <option value="income">Pemasukan (+)</option>
                                <option value="expense">Pengeluaran (-)</option>
                            </Select>
                        </div>
                        <div>
                            <Label>Kategori</Label>
                            <Select
                                value={form.data.category}
                                onChange={(e) => form.setData('category', e.target.value)}
                            >
                                {Object.entries(activeCategoryOptions).map(([val, label]) => (
                                    <option key={val} value={val}>
                                        {label}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Uraian / Keperluan</Label>
                        <Input
                            value={form.data.title}
                            onChange={(e) => form.setData('title', e.target.value)}
                            placeholder="Contoh: Pembelian Spanduk Class Meeting / Setoran Kas November"
                            required
                        />
                        <FieldError message={form.errors.title} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <Label>Nominal (Rp)</Label>
                            <Input
                                type="number"
                                min={100}
                                value={form.data.amount}
                                onChange={(e) => form.setData('amount', e.target.value)}
                                placeholder="50000"
                                required
                            />
                            <FieldError message={form.errors.amount} />
                        </div>
                        <div>
                            <Label>Tanggal</Label>
                            <Input
                                type="date"
                                value={form.data.transaction_date}
                                onChange={(e) => form.setData('transaction_date', e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <Label>Metode</Label>
                            <Select
                                value={form.data.payment_method}
                                onChange={(e) =>
                                    form.setData('payment_method', e.target.value as 'cash' | 'transfer' | 'other')
                                }
                            >
                                <option value="cash">Tunai</option>
                                <option value="transfer">Transfer / QRIS</option>
                                <option value="other">Lainnya</option>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label>Nomor Nota / Referensi (Opsional)</Label>
                            <Input
                                value={form.data.reference_code}
                                onChange={(e) => form.setData('reference_code', e.target.value)}
                                placeholder="KW-001/XI/2026"
                            />
                        </div>
                        <div>
                            <Label>Periode Kepengurusan</Label>
                            <Select
                                value={form.data.period_id}
                                onChange={(e) => form.setData('period_id', e.target.value)}
                            >
                                <option value="">— Tanpa Periode —</option>
                                {periods.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div>
                        <Label>Keterangan Tambahan (Opsional)</Label>
                        <Textarea
                            rows={2}
                            value={form.data.description}
                            onChange={(e) => form.setData('description', e.target.value)}
                            placeholder="Rincian pembelian atau sumber dana..."
                        />
                    </div>

                    <div>
                        <Label>Bukti Nota / Kuitansi (PDF/Foto, maks. 15 MB)</Label>
                        <Input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            onChange={(e) => form.setData('receipt', e.target.files?.[0] || null)}
                        />
                        <FieldError message={form.errors.receipt} />
                    </div>

                    <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                        <Button variant="outline" onClick={() => setModalOpen(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                        </Button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                open={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={() => {
                    if (!deleting) return;
                    router.delete(`${portalBase}/keuangan/${deleting.id}`, { onFinish: () => setDeleting(null) });
                }}
                title="Hapus Transaksi Kas?"
                description={`Transaksi "${deleting?.title}" akan dihapus dari buku kas aktif.`}
                confirmLabel="Ya, Hapus"
            />
        </AdminLayout>
    );
}

