import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FolderPlus,
  HandCoins,
  MessageSquarePlus,
  Plus,
  Scale,
  Search,
  Share2,
  SlidersHorizontal,
  Tags,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  X
} from 'lucide-react';
import { formatDisplayDate, getTodayIsoDate } from '@shared/date/dateUtils';
import { loadSharedProfileState } from '@shared/profile/profileService';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips, type FilterChipOption } from '@shared/ui/FilterChips';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  addDebtPayment,
  addDebtRecord,
  addFinanceCategory,
  addOpportunityDiscussion,
  addTransaction,
  CASH_FLOW_LABELS,
  computeDashboardMetrics,
  computeDebtTotals,
  computeOpportunitySummary,
  createOpportunityDecision,
  deleteDebtRecord,
  deleteFinanceCategory,
  deleteOpportunityDecision,
  deleteTransaction,
  exportOpportunityToWhatsAppText,
  formatIdr,
  getExpectedBenefit,
  importOpportunityFromWhatsAppText,
  LIQUIDITY_LABELS,
  loadFinanceState,
  queryTransactions,
  rekapDebtsByPerson,
  saveFinanceState,
  toggleDecisionSubOption
} from './financeService';
import type {
  CashFlowClass,
  DebtDirection,
  FinanceRangePreset,
  FinanceState,
  LiquidityEase,
  OpportunityDiscussionStance,
  TransactionType
} from './types';

type FinanceTab = 'dashboard' | 'transactions' | 'opportunity' | 'debts';

const RANGE_OPTIONS: readonly FilterChipOption<FinanceRangePreset>[] = [
  { value: '1d', label: '1 Hari' },
  { value: '1w', label: '1 Minggu' },
  { value: '1m', label: '1 Bulan' },
  { value: 'custom', label: 'Rentang Tanggal' }
];

export function FinanceScreen() {
  const [state, setState] = useState<FinanceState>(() => loadFinanceState());
  const [activeTab, setActiveTab] = useState<FinanceTab>('dashboard');

  // Global Filters (berlaku untuk Dashboard/Chart DAN List Transaksi)
  const [rangePreset, setRangePreset] = useState<FinanceRangePreset>('1m');
  const [customStart, setCustomStart] = useState(() => getTodayIsoDate());
  const [customEnd, setCustomEnd] = useState(() => getTodayIsoDate());
  const [classFilter, setClassFilter] = useState<CashFlowClass | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<TransactionType | 'all'>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Add Transaction Sheet
  const [txSheetOpen, setTxSheetOpen] = useState(false);
  const [txTitle, setTxTitle] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txClass, setTxClass] = useState<CashFlowClass>('operating');
  const [txCatId, setTxCatId] = useState('fcat_food');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(() => getTodayIsoDate());
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState<string | null>(null);

  // Add Opportunity Decision Sheet
  const profileFullName = loadSharedProfileState().core?.fullName?.trim() ?? '';
  const [fallbackAuthorName, setFallbackAuthorName] = useState(profileFullName);
  const [waImportOpen, setWaImportOpen] = useState(false);
  const [waImportText, setWaImportText] = useState('');
  const [waImportError, setWaImportError] = useState<string | null>(null);
  const [discDrafts, setDiscDrafts] = useState<
    Record<string, { stance: OpportunityDiscussionStance; message: string }>
  >({});

  const [decSheetOpen, setDecSheetOpen] = useState(false);
  const [decTitle, setDecTitle] = useState('');
  const [decNote, setDecNote] = useState('');
  const [decOptions, setDecOptions] = useState([
    {
      title: '',
      type: 'expense' as TransactionType,
      cashFlowClass: 'operating' as CashFlowClass,
      categoryId: 'fcat_daily',
      estimatedAmount: '',
      benefitScore: '70',
      confidencePercent: '100',
      liquidityEase: 'low' as LiquidityEase,
      argument: '',
      chosen: true
    },
    {
      title: '',
      type: 'expense' as TransactionType,
      cashFlowClass: 'investing' as CashFlowClass,
      categoryId: 'fcat_invest_buy',
      estimatedAmount: '',
      benefitScore: '80',
      confidencePercent: '100',
      liquidityEase: 'high' as LiquidityEase,
      argument: '',
      chosen: false
    }
  ]);
  const [decError, setDecError] = useState<string | null>(null);

  // Debts State
  const [debtDirection, setDebtDirection] = useState<DebtDirection>('payable');
  const [debtSort, setDebtSort] = useState<'desc' | 'asc'>('desc');
  const [debtSheetOpen, setDebtSheetOpen] = useState(false);
  const [debtPerson, setDebtPerson] = useState('');
  const [debtPrincipal, setDebtPrincipal] = useState('');
  const [debtInterest, setDebtInterest] = useState('0');
  const [debtDueDate, setDebtDueDate] = useState('');
  const [debtNote, setDebtNote] = useState('');
  const [debtError, setDebtError] = useState<string | null>(null);

  // Debt Payment Sheet
  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  // Category Manager Sheet
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatClass, setNewCatClass] = useState<CashFlowClass>('operating');
  const [newCatType, setNewCatType] = useState<TransactionType>('expense');
  const [catError, setCatError] = useState<string | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'tx' | 'dec' | 'debt';
    id: string;
    title: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveFinanceState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );

  const filteredTransactions = useMemo(
    () =>
      queryTransactions(state, {
        preset: rangePreset,
        customStartDate: customStart,
        customEndDate: customEnd,
        cashFlowClass: classFilter,
        type: typeFilter,
        categoryId: catFilter,
        searchQuery
      }),
    [state, rangePreset, customStart, customEnd, classFilter, typeFilter, catFilter, searchQuery]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(filteredTransactions, state.categories),
    [filteredTransactions, state.categories]
  );

  const debtRekap = useMemo(
    () => rekapDebtsByPerson(state.debts, debtDirection, debtSort),
    [state.debts, debtDirection, debtSort]
  );

  const availableCatsForTx = useMemo(() => {
    const matched = state.categories.filter(
      (c) =>
        c.cashFlowClass === txClass &&
        (c.txType === 'both' || c.txType === txType)
    );
    return matched.length > 0
      ? matched
      : state.categories.filter((c) => c.cashFlowClass === txClass);
  }, [state.categories, txClass, txType]);

  const openAddTxSheet = () => {
    setTxTitle('');
    setTxType('expense');
    setTxClass('operating');
    setTxCatId('fcat_food');
    setTxAmount('');
    setTxDate(getTodayIsoDate());
    setTxNote('');
    setTxError(null);
    setTxSheetOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    setTxError(null);
    const res = addTransaction(state, {
      title: txTitle,
      type: txType,
      cashFlowClass: txClass,
      categoryId: txCatId,
      amount: Number(txAmount),
      date: txDate,
      note: txNote
    });
    if (!res.ok) {
      setTxError(res.error ?? 'Gagal menyimpan transaksi.');
      return;
    }
    setState(res.state);
    setTxSheetOpen(false);
    setToast('Transaksi tersimpan.');
  };

  const handleSaveDecision = (e: React.FormEvent) => {
    e.preventDefault();
    setDecError(null);
    const activeAuthor = profileFullName || fallbackAuthorName.trim() || undefined;
    const res = createOpportunityDecision(state, {
      title: decTitle,
      note: decNote,
      authorName: activeAuthor,
      options: decOptions.map((o) => ({
        ...o,
        authorName: activeAuthor,
        estimatedAmount: Number(o.estimatedAmount) || 0,
        benefitScore: Number(o.benefitScore) || 0,
        confidencePercent: o.confidencePercent === '' ? 100 : Number(o.confidencePercent)
      }))
    });
    if (!res.ok) {
      setDecError(res.error ?? 'Gagal menyimpan keputusan.');
      return;
    }
    setState(res.state);
    setDecSheetOpen(false);
    setToast('Opsi keputusan tersimpan.');
  };

  const handleSaveDebt = (e: React.FormEvent) => {
    e.preventDefault();
    setDebtError(null);
    const res = addDebtRecord(state, {
      direction: debtDirection,
      personName: debtPerson,
      principal: Number(debtPrincipal),
      interestPercent: Number(debtInterest) || 0,
      dueDate: debtDueDate || null,
      note: debtNote
    });
    if (!res.ok) {
      setDebtError(res.error ?? 'Gagal menyimpan catatan hutang.');
      return;
    }
    setState(res.state);
    setDebtSheetOpen(false);
    setToast('Catatan hutang-piutang tersimpan.');
  };

  const handleSaveDebtPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDebtId) return;
    setPayError(null);
    const res = addDebtPayment(state, payingDebtId, {
      amount: Number(payAmount),
      note: payNote
    });
    if (!res.ok) {
      setPayError(res.error ?? 'Gagal mencatat cicilan.');
      return;
    }
    setState(res.state);
    setPayingDebtId(null);
    setToast('Pembayaran cicilan tercatat.');
  };

  const maxTrendValue = useMemo(() => {
    let max = 1;
    for (const p of metrics.trend) {
      if (p.income > max) max = p.income;
      if (p.expense > max) max = p.expense;
    }
    return max;
  }, [metrics.trend]);

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 max-w-xs -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg dark:bg-slate-800">
          {toast}
        </div>
      )}

      {/* 4 Sub-Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeTab === 'dashboard'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeTab === 'transactions'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Wallet className="h-3.5 w-3.5 text-sky-600" />
          <span>Transaksi</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('opportunity')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeTab === 'opportunity'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Scale className="h-3.5 w-3.5 text-violet-600" />
          <span>Opsi/Cost</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('debts')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold ${
            activeTab === 'debts'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <HandCoins className="h-3.5 w-3.5 text-amber-600" />
          <span>Hutang</span>
        </button>
      </div>

      {/* COMPACT GLOBAL FILTER BAR (Berlaku pada Dashboard/Chart & List Transaksi) */}
      {(activeTab === 'dashboard' || activeTab === 'transactions') && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`flex min-h-[38px] flex-1 items-center justify-between rounded-xl border px-3 text-xs font-medium ${
                filtersOpen ||
                searchQuery ||
                classFilter !== 'all' ||
                typeFilter !== 'all' ||
                catFilter !== 'all'
                  ? 'border-emerald-500 bg-emerald-50/50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <span className="flex items-center gap-1.5 truncate">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Filter ({RANGE_OPTIONS.find((r) => r.value === rangePreset)?.label})
                </span>
              </span>
              <span className="text-[10px] font-bold">{filtersOpen ? '▲' : '▼'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCatError(null);
                setCatManagerOpen(true);
              }}
              className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
            >
              <Tags className="h-3.5 w-3.5 text-emerald-600" />
              <span>Kategori</span>
            </button>
          </div>

          {filtersOpen && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari transaksi..."
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 pl-8 pr-8 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <FilterChips
                options={RANGE_OPTIONS}
                selected={rangePreset}
                onChange={setRangePreset}
              />

              {rangePreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs"
                  />
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value as CashFlowClass | 'all')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium"
                >
                  <option value="all">Semua Arus</option>
                  <option value="operating">Operasi</option>
                  <option value="investing">Investasi</option>
                  <option value="financing">Pendanaan</option>
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as TransactionType | 'all')}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium"
                >
                  <option value="all">Semua Tipe</option>
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium"
                >
                  <option value="all">Semua Kat</option>
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 1: DASHBOARD & CHARTS */}
      {/* ======================================================= */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="rounded-2xl bg-slate-900 p-4 text-white">
            <p className="text-xs text-slate-400">
              Arus Kas Bersih (Net Cash Flow • {filteredTransactions.length} transaksi)
            </p>
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Selisih (Pemasukan − Pengeluaran)
                </span>
                <p
                  className={`mt-1 text-2xl font-extrabold ${
                    metrics.netCashFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {metrics.netCashFlow > 0 ? '+' : ''}
                  {formatIdr(metrics.netCashFlow)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-800 px-2.5 py-1.5 text-right">
                <span className="block text-[10px] text-slate-400">Rasio Pengeluaran</span>
                <span className="text-xs font-extrabold text-amber-300">
                  {metrics.expenseToIncomePercent !== null
                    ? `${metrics.expenseToIncomePercent}%`
                    : '—'}
                </span>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-xs">
              <div>
                <span className="text-slate-400">Total Pemasukan</span>
                <p className="font-bold text-emerald-300">
                  {formatIdr(metrics.totalIncome)}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Total Pengeluaran</span>
                <p className="font-bold text-rose-300">
                  {formatIdr(metrics.totalExpense)}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-slate-800/80 px-3 py-2 text-[11px]">
              <span className="font-semibold text-slate-300">Perhitungan Perpuluhan (10%)</span>
              <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                Coming Soon (Belum Dihitung)
              </span>
            </div>
          </div>

          {/* Chart 1: Trend Perubahan dari Saat ke Saat */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Perubahan dari Saat ke Saat
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[10px]">
                <span className="flex items-center gap-1 text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Masuk
                </span>
                <span className="flex items-center gap-1 text-rose-600">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Keluar
                </span>
              </div>
            </div>

            {metrics.trend.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Belum ada transaksi pada filter ini.
              </p>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="flex min-w-max items-end gap-3 pt-2" style={{ height: 140 }}>
                  {metrics.trend.map((pt) => {
                    const incH = Math.max(4, Math.round((pt.income / maxTrendValue) * 96));
                    const expH = Math.max(4, Math.round((pt.expense / maxTrendValue) * 96));
                    return (
                      <div key={pt.date} className="flex flex-col items-center gap-1">
                        <div className="flex items-end gap-1" style={{ height: 100 }}>
                          <div
                            className="w-3.5 rounded-t bg-emerald-500"
                            style={{ height: pt.income > 0 ? incH : 2 }}
                            title={`Masuk: ${formatIdr(pt.income)}`}
                          />
                          <div
                            className="w-3.5 rounded-t bg-rose-500"
                            style={{ height: pt.expense > 0 ? expH : 2 }}
                            title={`Keluar: ${formatIdr(pt.expense)}`}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-500">
                          {pt.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Chart 2: Komposisi 3 Pos Manajemen Arus Kas */}
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Klasifikasi Arus Kas (Manajemen)
            </h2>
            {(['operating', 'investing', 'financing'] as const).map((cls) => {
              const row = metrics.byClass[cls];
              return (
                <div
                  key={cls}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-900">Arus Kas {CASH_FLOW_LABELS[cls]}</span>
                    <span className={row.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                      {formatIdr(row.net)}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                    <span>Masuk: {formatIdr(row.income)}</span>
                    <span>Keluar: {formatIdr(row.expense)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart 3: Alokasi Pengeluaran per Kategori */}
          {metrics.expenseByCategory.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Alokasi Pengeluaran per Kategori
              </h2>
              {metrics.expenseByCategory.map((item) => (
                <div key={item.categoryId} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">
                      {item.categoryName}{' '}
                      <span className="text-[10px] text-slate-500">
                        ({CASH_FLOW_LABELS[item.cashFlowClass]})
                      </span>
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatIdr(item.amount)} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-rose-500"
                      style={{ width: `${Math.min(100, item.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 2: TRANSAKSI TEREALISASI */}
      {/* ======================================================= */}
      {activeTab === 'transactions' && (
        <div className="space-y-3">
          {filteredTransactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-6 w-6" />}
              title="Belum ada transaksi"
              description="Ketuk tombol + Catat di kanan bawah untuk mencatat pemasukan atau pengeluaran."
              action={
                <button
                  type="button"
                  onClick={openAddTxSheet}
                  className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white"
                >
                  + Catat Transaksi
                </button>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="grid grid-cols-[54px_1fr_auto] gap-2 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <span>Tgl</span>
                <span>Transaksi</span>
                <span>Nominal</span>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => {
                  const cat = categoryMap.get(tx.categoryId);
                  const isInc = tx.type === 'income';
                  return (
                    <div
                      key={tx.id}
                      className="grid grid-cols-[54px_1fr_auto] items-center gap-2 px-2.5 py-2"
                    >
                      <span className="text-[10px] font-medium text-slate-500">
                        {tx.date.slice(5)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {tx.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {cat?.name ?? 'Lainnya'} • {CASH_FLOW_LABELS[tx.cashFlowClass]}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isInc ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {isInc ? '+' : '-'}
                          {formatIdr(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({ kind: 'tx', id: tx.id, title: tx.title })
                          }
                          className="text-rose-600"
                          aria-label="Hapus transaksi"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 3: OPSI KEPUTUSAN & OPPORTUNITY COST */}
      {/* ======================================================= */}
      {activeTab === 'opportunity' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDecTitle('');
                setDecNote('');
                setDecError(null);
                setDecSheetOpen(true);
              }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Catat Opsi Baru</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWaImportError(null);
                setWaImportText('');
                setWaImportOpen(true);
              }}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <Upload className="h-4 w-4" />
              <span>Import WhatsApp</span>
            </button>
          </div>

          {!profileFullName && (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-semibold">
                Nama penulis belum diisi di Data Diri. Isi sementara di sini atau lengkapi di modul
                Data Diri:
              </p>
              <input
                type="text"
                value={fallbackAuthorName}
                onChange={(e) => setFallbackAuthorName(e.target.value)}
                placeholder="Nama Anda (mis. Fredy / Ibu)"
                className="min-h-[36px] w-full rounded-lg border border-amber-300 bg-white px-2.5 text-xs text-slate-900 dark:border-amber-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          )}

          {state.decisions.length === 0 ? (
            <EmptyState
              icon={<Scale className="h-6 w-6" />}
              title="Belum ada catatan opsi keputusan"
              description="Bandingkan beberapa sub-keputusan beserta argumennya, lalu salin ke WhatsApp untuk diskusi bersama."
            />
          ) : (
            state.decisions.map((dec) => {
              const summary = computeOpportunitySummary(dec);
              const discDraft = discDrafts[dec.id] ?? {
                stance: 'catatan' as OpportunityDiscussionStance,
                message: ''
              };
              const catNameMap = new Map(state.categories.map((c) => [c.id, c.name]));
              return (
                <article
                  key={dec.id}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{formatDisplayDate(dec.date)}</span>
                        {dec.authorName && (
                          <span className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                            Penulis: {dec.authorName}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                        {dec.title}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const msg = exportOpportunityToWhatsAppText(dec, catNameMap);
                          const ok = await copyTextToClipboard(msg);
                          setToast(
                            ok
                              ? 'Pesan opsi & diskusi tersalin! Tinggal paste ke WhatsApp.'
                              : 'Gagal menyalin otomatis.'
                          );
                        }}
                        className="flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-bold text-white"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Salin WA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({ kind: 'dec', id: dec.id, title: dec.title })
                        }
                        className="flex h-8 w-8 items-center justify-center text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {dec.options.map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs ${
                          opt.chosen
                            ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={opt.chosen}
                          onChange={() =>
                            setState((prev) =>
                              toggleDecisionSubOption(prev, dec.id, opt.id)
                            )
                          }
                          className="mt-0.5 h-4 w-4 accent-emerald-600"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 font-bold">
                            <span className="text-slate-900 dark:text-white">
                              {opt.title}
                            </span>
                            <span>{formatIdr(opt.estimatedAmount)}</span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {categoryMap.get(opt.categoryId)?.name ?? 'Kategori'} •{' '}
                            {CASH_FLOW_LABELS[opt.cashFlowClass]} • Skor:{' '}
                            {opt.benefitScore} × {opt.confidencePercent ?? 100}% ={' '}
                            <strong>{getExpectedBenefit(opt)}</strong>
                            {opt.authorName ? ` • Oleh: ${opt.authorName}` : ''}
                          </p>
                          <p className="text-[11px] text-sky-700 dark:text-sky-400">
                            Exit ke Cash: {LIQUIDITY_LABELS[opt.liquidityEase ?? 'medium']}
                          </p>
                          {opt.argument && (
                            <p className="mt-1 text-[11px] italic text-slate-600 dark:text-slate-300">
                              Argumen: {opt.argument}
                            </p>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>

                  <div className="space-y-1 rounded-xl bg-slate-900 p-3 text-xs text-white">
                    <p>
                      <span className="text-slate-400">Total Diambil:</span>{' '}
                      <strong>{formatIdr(summary.chosenCost)}</strong> (Expected Skor:{' '}
                      {summary.chosenExpectedBenefit})
                    </p>
                    {summary.bestForegoneOption ? (
                      <p>
                        <span className="text-slate-400">Opsi Terbaik Dilepas:</span>{' '}
                        <strong>{summary.bestForegoneOption.title}</strong> (Expected:{' '}
                        {getExpectedBenefit(summary.bestForegoneOption)} • Selisih:{' '}
                        {summary.roughOpportunityCostBenefit >= 0 ? '+' : ''}
                        {summary.roughOpportunityCostBenefit})
                      </p>
                    ) : (
                      <p className="text-emerald-300">
                        Semua opsi pada keputusan ini dipilih.
                      </p>
                    )}
                  </div>

                  {/* Ruang Diskusi Terstruktur (Anti Saling Potong) */}
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      <MessageSquarePlus className="h-3.5 w-3.5 text-violet-600" />
                      <span>
                        Diskusi Terstruktur ({(dec.discussions ?? []).length})
                      </span>
                    </div>
                    {(dec.discussions ?? []).length > 0 && (
                      <div className="space-y-1.5">
                        {(dec.discussions ?? []).map((d) => (
                          <div
                            key={d.id}
                            className="rounded-lg bg-white p-2 text-[11px] dark:bg-slate-900"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {d.authorName}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {d.stance}
                              </span>
                            </div>
                            <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                              {d.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <select
                        value={discDraft.stance}
                        onChange={(e) =>
                          setDiscDrafts((prev) => ({
                            ...prev,
                            [dec.id]: {
                              ...discDraft,
                              stance: e.target.value as OpportunityDiscussionStance
                            }
                          }))
                        }
                        className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="catatan">Catatan</option>
                        <option value="setuju">Setuju</option>
                        <option value="pertanyaan">Pertanyaan</option>
                        <option value="alternatif">Alternatif</option>
                      </select>
                      <input
                        type="text"
                        value={discDraft.message}
                        onChange={(e) =>
                          setDiscDrafts((prev) => ({
                            ...prev,
                            [dec.id]: { ...discDraft, message: e.target.value }
                          }))
                        }
                        placeholder="Tulis tanggapan Anda dengan tenang..."
                        className="min-h-[36px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const author =
                            profileFullName || fallbackAuthorName.trim() || '';
                          const res = addOpportunityDiscussion(state, dec.id, {
                            authorName: author,
                            stance: discDraft.stance,
                            message: discDraft.message
                          });
                          if (!res.ok) {
                            setToast(res.error ?? 'Gagal menambah tanggapan.');
                            return;
                          }
                          setState(res.state);
                          setDiscDrafts((prev) => ({
                            ...prev,
                            [dec.id]: { stance: 'catatan', message: '' }
                          }));
                        }}
                        className="min-h-[36px] shrink-0 rounded-lg bg-violet-600 px-3 text-[11px] font-bold text-white"
                      >
                        Kirim
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 4: HUTANG & PIUTANG */}
      {/* ======================================================= */}
      {activeTab === 'debts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setDebtDirection('payable')}
              className={`min-h-[40px] rounded-lg text-xs font-bold ${
                debtDirection === 'payable'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Saya Hutang ke Siapa
            </button>
            <button
              type="button"
              onClick={() => setDebtDirection('receivable')}
              className={`min-h-[40px] rounded-lg text-xs font-bold ${
                debtDirection === 'receivable'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Siapa Hutang ke Saya
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setDebtSort((s) => (s === 'desc' ? 'asc' : 'desc'))}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
            >
              Urutkan: {debtSort === 'desc' ? 'Terbesar → Terkecil' : 'Terkecil → Terbesar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDebtPerson('');
                setDebtPrincipal('');
                setDebtInterest('0');
                setDebtDueDate('');
                setDebtNote('');
                setDebtError(null);
                setDebtSheetOpen(true);
              }}
              className="min-h-[40px] rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white"
            >
              + Catat {debtDirection === 'payable' ? 'Hutang' : 'Piutang'}
            </button>
          </div>

          {debtRekap.length === 0 ? (
            <EmptyState
              icon={<HandCoins className="h-6 w-6" />}
              title="Belum ada catatan"
              description={
                debtDirection === 'payable'
                  ? 'Belum ada catatan hutang Anda ke orang lain.'
                  : 'Belum ada catatan orang lain berhutang ke Anda.'
              }
            />
          ) : (
            <div className="space-y-3">
              {debtRekap.map((person) => (
                <div
                  key={person.personName}
                  className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {person.personName}
                      </h3>
                      {person.nearestDueDate && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400">
                          Tenggat terdekat: {formatDisplayDate(person.nearestDueDate)}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500">Total Sisa</span>
                      <p className="text-sm font-extrabold text-rose-600">
                        {formatIdr(person.totalRemaining)}
                      </p>
                    </div>
                  </div>

                  {person.records.map((rec) => {
                    const tot = computeDebtTotals(rec);
                    return (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800">
                            Pokok: {formatIdr(tot.principal)} • Bunga: {rec.interestPercent}%
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tot.isPaidOff
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {tot.isPaidOff ? 'Lunas' : `Sisa ${formatIdr(tot.remaining)}`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Dicatat: {formatDisplayDate(rec.date)}
                          {rec.dueDate ? ` • Tenggat: ${rec.dueDate}` : ' • Tanpa tenggat'}
                        </p>
                        {rec.note && <p className="text-[11px] text-slate-600">{rec.note}</p>}

                        <div className="flex justify-end gap-2 pt-1">
                          {!tot.isPaidOff && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingDebtId(rec.id);
                                setPayAmount(String(tot.remaining));
                                setPayNote('');
                                setPayError(null);
                              }}
                              className="flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Cicil / Lunasi</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteConfirm({
                                kind: 'debt',
                                id: rec.id,
                                title: `${rec.personName} (${formatIdr(rec.principal)})`
                              })
                            }
                            className="text-[11px] font-medium text-rose-600"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Floating Add Button on Dashboard / Transactions */}
      {(activeTab === 'dashboard' || activeTab === 'transactions') && (
        <button
          type="button"
          onClick={openAddTxSheet}
          className="fixed bottom-6 right-4 z-20 flex h-14 items-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-lg active:scale-95 sm:right-[calc(50%-15rem)]"
        >
          <Plus className="h-5 w-5" />
          <span>Catat</span>
        </button>
      )}

      {/* ADD TRANSACTION SHEET */}
      <BottomSheet
        open={txSheetOpen}
        onClose={() => setTxSheetOpen(false)}
        title="Catat Transaksi Terealisasi"
      >
        <form onSubmit={handleSaveTx} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTxType('expense')}
              className={`min-h-[42px] rounded-xl text-xs font-bold ${
                txType === 'expense'
                  ? 'bg-rose-600 text-white'
                  : 'border border-slate-200 text-slate-700'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => setTxType('income')}
              className={`min-h-[42px] rounded-xl text-xs font-bold ${
                txType === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 text-slate-700'
              }`}
            >
              Pemasukan
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Klasifikasi Arus Kas (Manajemen)
            </label>
            <select
              value={txClass}
              onChange={(e) => {
                const nextCls = e.target.value as CashFlowClass;
                setTxClass(nextCls);
                const firstCat = state.categories.find((c) => c.cashFlowClass === nextCls);
                if (firstCat) setTxCatId(firstCat.id);
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="operating">Operasi (Rutin Harian / Gaji)</option>
              <option value="investing">Investasi (Aset / Saham / Hasil)</option>
              <option value="financing">Pendanaan (Hutang / Piutang)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kategori
            </label>
            <select
              value={txCatId}
              onChange={(e) => setTxCatId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {availableCatsForTx.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={txTitle}
            onChange={(e) => setTxTitle(e.target.value)}
            placeholder="Judul transaksi (mis. Makan siang, Beli reksadana)"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Nominal (Rp)"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="date"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <textarea
            rows={2}
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            placeholder="Catatan (opsional)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />

          {txError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {txError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Transaksi
          </button>
        </form>
      </BottomSheet>

      {/* ADD OPPORTUNITY DECISION SHEET */}
      <BottomSheet
        open={decSheetOpen}
        onClose={() => setDecSheetOpen(false)}
        title="Catat Opsi Keputusan"
      >
        <form onSubmit={handleSaveDecision} className="space-y-3.5">
          <input
            type="text"
            value={decTitle}
            onChange={(e) => setDecTitle(e.target.value)}
            placeholder="Judul keputusan (mis. Alokasi uang bonus)"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />

          {decOptions.map((opt, idx) => (
            <div key={idx} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Sub-Keputusan #{idx + 1}</span>
                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={opt.chosen}
                    onChange={(e) =>
                      setDecOptions((prev) =>
                        prev.map((o, i) =>
                          i === idx ? { ...o, chosen: e.target.checked } : o
                        )
                      )
                    }
                  />
                  <span>Diambil</span>
                </label>
              </div>
              <input
                type="text"
                value={opt.title}
                onChange={(e) =>
                  setDecOptions((prev) =>
                    prev.map((o, i) => (i === idx ? { ...o, title: e.target.value } : o))
                  )
                }
                placeholder="Nama opsi..."
                className="min-h-[40px] w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={opt.cashFlowClass}
                  onChange={(e) => {
                    const cls = e.target.value as CashFlowClass;
                    const cat = state.categories.find((c) => c.cashFlowClass === cls);
                    setDecOptions((prev) =>
                      prev.map((o, i) =>
                        i === idx
                          ? { ...o, cashFlowClass: cls, categoryId: cat?.id ?? o.categoryId }
                          : o
                      )
                    );
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 text-xs"
                >
                  <option value="operating">Operasi</option>
                  <option value="investing">Investasi</option>
                  <option value="financing">Pendanaan</option>
                </select>
                <select
                  value={opt.categoryId}
                  onChange={(e) =>
                    setDecOptions((prev) =>
                      prev.map((o, i) =>
                        i === idx ? { ...o, categoryId: e.target.value } : o
                      )
                    )
                  }
                  className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 text-xs"
                >
                  {state.categories
                    .filter((c) => c.cashFlowClass === opt.cashFlowClass)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={opt.estimatedAmount}
                  onChange={(e) =>
                    setDecOptions((prev) =>
                      prev.map((o, i) =>
                        i === idx ? { ...o, estimatedAmount: e.target.value } : o
                      )
                    )
                  }
                  placeholder="Estimasi Rp"
                  className="min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs"
                />
                <input
                  type="number"
                  value={opt.benefitScore}
                  onChange={(e) =>
                    setDecOptions((prev) =>
                      prev.map((o, i) =>
                        i === idx ? { ...o, benefitScore: e.target.value } : o
                      )
                    )
                  }
                  placeholder="Skor Manfaat (1-100)"
                  className="min-h-[38px] rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                    Keyakinan Berhasil (% • default 100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={opt.confidencePercent}
                    onChange={(e) =>
                      setDecOptions((prev) =>
                        prev.map((o, i) =>
                          i === idx ? { ...o, confidencePercent: e.target.value } : o
                        )
                      )
                    }
                    className="min-h-[38px] w-full rounded-lg border border-slate-200 px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                    Kemudahan Exit ke Cash
                  </label>
                  <select
                    value={opt.liquidityEase}
                    onChange={(e) =>
                      setDecOptions((prev) =>
                        prev.map((o, i) =>
                          i === idx
                            ? { ...o, liquidityEase: e.target.value as LiquidityEase }
                            : o
                        )
                      )
                    }
                    className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="high">Mudah (Cair Cepat)</option>
                    <option value="medium">Sedang (Mingguan/Bln)</option>
                    <option value="low">Sulit (Terkunci)</option>
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={opt.argument}
                onChange={(e) =>
                  setDecOptions((prev) =>
                    prev.map((o, i) =>
                      i === idx ? { ...o, argument: e.target.value } : o
                    )
                  )
                }
                placeholder="Argumen memilih / melepas opsi ini..."
                className="min-h-[38px] w-full rounded-lg border border-slate-200 px-2.5 text-xs"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setDecOptions((prev) => [
                ...prev,
                {
                  title: '',
                  type: 'expense',
                  cashFlowClass: 'operating',
                  categoryId: 'fcat_daily',
                  estimatedAmount: '',
                  benefitScore: '50',
                  confidencePercent: '100',
                  liquidityEase: 'medium' as LiquidityEase,
                  argument: '',
                  chosen: false
                }
              ])
            }
            className="min-h-[38px] w-full rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
          >
            + Tambah Sub-Keputusan
          </button>

          {decError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {decError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-violet-600 text-sm font-bold text-white"
          >
            Simpan Keputusan
          </button>
        </form>
      </BottomSheet>

      {/* ADD DEBT SHEET */}
      <BottomSheet
        open={debtSheetOpen}
        onClose={() => setDebtSheetOpen(false)}
        title={debtDirection === 'payable' ? 'Catat Saya Hutang' : 'Catat Piutang Orang'}
      >
        <form onSubmit={handleSaveDebt} className="space-y-3.5">
          <input
            type="text"
            value={debtPerson}
            onChange={(e) => setDebtPerson(e.target.value)}
            placeholder="Nama orang..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              value={debtPrincipal}
              onChange={(e) => setDebtPrincipal(e.target.value)}
              placeholder="Nominal Pokok (Rp)"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="number"
              min={0}
              step="0.1"
              value={debtInterest}
              onChange={(e) => setDebtInterest(e.target.value)}
              placeholder="Bunga % (default 0)"
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Tenggat Pembayaran (Opsional)
            </label>
            <input
              type="date"
              value={debtDueDate}
              onChange={(e) => setDebtDueDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={debtNote}
            onChange={(e) => setDebtNote(e.target.value)}
            placeholder="Catatan (opsional)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          {debtError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {debtError}
            </p>
          )}
          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-amber-600 text-sm font-bold text-white"
          >
            Simpan
          </button>
        </form>
      </BottomSheet>

      {/* DEBT PAYMENT SHEET */}
      <BottomSheet
        open={Boolean(payingDebtId)}
        onClose={() => setPayingDebtId(null)}
        title="Catat Cicilan / Pelunasan"
      >
        <form onSubmit={handleSaveDebtPayment} className="space-y-3.5">
          <input
            type="number"
            min={1}
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            placeholder="Nominal dibayar (Rp)"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          <input
            type="text"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
            placeholder="Catatan pembayaran (opsional)"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          {payError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {payError}
            </p>
          )}
          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Pembayaran
          </button>
        </form>
      </BottomSheet>

      {/* CATEGORY MANAGER SHEET */}
      <BottomSheet
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        title="Editor Kategori Arus Kas"
      >
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCatError(null);
              const res = addFinanceCategory(state, {
                name: newCatName,
                cashFlowClass: newCatClass,
                txType: newCatType
              });
              if (!res.ok) {
                setCatError(res.error ?? 'Gagal menambah kategori.');
                return;
              }
              setState(res.state);
              setNewCatName('');
            }}
            className="space-y-2 rounded-xl border border-slate-200 p-3"
          >
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nama kategori baru..."
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCatClass}
                onChange={(e) => setNewCatClass(e.target.value as CashFlowClass)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="operating">Operasi</option>
                <option value="investing">Investasi</option>
                <option value="financing">Pendanaan</option>
              </select>
              <select
                value={newCatType}
                onChange={(e) => setNewCatType(e.target.value as TransactionType)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs"
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
              </select>
            </div>
            <button
              type="submit"
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-emerald-600"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Tambah Kategori</span>
            </button>
          </form>

          {catError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {catError}
            </p>
          )}

          <div className="space-y-2">
            {state.categories.map((cat) => (
              <div
                key={cat.id}
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Arus Kas {CASH_FLOW_LABELS[cat.cashFlowClass]} •{' '}
                    {cat.txType === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCatError(null);
                    const res = deleteFinanceCategory(state, cat.id);
                    if (!res.ok) setCatError(res.error ?? 'Tidak bisa dihapus.');
                    else setState(res.state);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </BottomSheet>

      {/* IMPORT OPSI WHATSAPP SHEET */}
      <BottomSheet
        open={waImportOpen}
        onClose={() => setWaImportOpen(false)}
        title="Import Opsi & Diskusi dari WhatsApp"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Tempel seluruh pesan WhatsApp yang berisi blok{' '}
            <code>[[WB-OPSI-START]]...[[WB-OPSI-END]]</code>. Jika keputusan yang sama sudah ada,
            opsi &amp; tanggapan baru otomatis digabungkan tanpa duplikasi.
          </p>
          <textarea
            rows={6}
            value={waImportText}
            onChange={(e) => setWaImportText(e.target.value)}
            placeholder="Tempel pesan WhatsApp di sini..."
            className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800"
          />
          {waImportError && (
            <p className="text-xs text-rose-600">{waImportError}</p>
          )}
          <button
            type="button"
            onClick={() => {
              setWaImportError(null);
              const res = importOpportunityFromWhatsAppText(state, waImportText);
              if (!res.ok) {
                setWaImportError(res.error ?? 'Gagal mengimpor pesan.');
                return;
              }
              setState(res.state);
              setWaImportOpen(false);
              setToast(
                res.mode === 'merged'
                  ? 'Diskusi & opsi baru digabungkan ke keputusan yang ada!'
                  : 'Opsi keputusan dari WhatsApp berhasil di-import!'
              );
            }}
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-xs font-bold text-white"
          >
            Import Sekarang
          </button>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title="Hapus Data?"
        message={`"${deleteConfirm?.title ?? ''}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        destructive
        onConfirm={() => {
          if (!deleteConfirm) return;
          if (deleteConfirm.kind === 'tx') {
            setState((prev) => deleteTransaction(prev, deleteConfirm.id));
          } else if (deleteConfirm.kind === 'dec') {
            setState((prev) => deleteOpportunityDecision(prev, deleteConfirm.id));
          } else {
            setState((prev) => deleteDebtRecord(prev, deleteConfirm.id));
          }
          setDeleteConfirm(null);
          setToast('Data dihapus.');
        }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
