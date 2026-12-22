import {
  CATEGORY_NOT_EMPTY_ERROR,
  generateId
} from '@shared/categories/categoryService';
import {
  getFilterStartIsoDate,
  getTodayIsoDate
} from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type {
  CashFlowClass,
  DebtDirection,
  DebtRecord,
  DecisionSubOption,
  FinanceCategory,
  FinanceRangePreset,
  FinanceState,
  FinanceTransaction,
  LiquidityEase,
  OpportunityDecision,
  TransactionType
} from './types';

export const LIQUIDITY_LABELS: Record<LiquidityEase, string> = {
  high: 'Mudah Exit (Cair Cepat)',
  medium: 'Sedang (Mingguan/Bulanan)',
  low: 'Sulit Exit (Terkunci)'
};

export const FINANCE_STORAGE_KEY = 'finance_v1';

export const CASH_FLOW_LABELS: Record<CashFlowClass, string> = {
  operating: 'Operasi',
  investing: 'Investasi',
  financing: 'Pendanaan'
};

export const DEFAULT_FINANCE_CATEGORIES: FinanceCategory[] = [
  // Arus Kas Operasi
  { id: 'fcat_salary', name: 'Gaji / Pendapatan', cashFlowClass: 'operating', txType: 'income', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_bonus', name: 'Bonus / Usaha', cashFlowClass: 'operating', txType: 'income', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_food', name: 'Makan & Minum', cashFlowClass: 'operating', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_transport', name: 'Transportasi', cashFlowClass: 'operating', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_daily', name: 'Kebutuhan Harian', cashFlowClass: 'operating', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_health', name: 'Kesehatan & Olahraga', cashFlowClass: 'operating', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_fun', name: 'Hiburan', cashFlowClass: 'operating', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  // Arus Kas Investasi
  { id: 'fcat_invest_buy', name: 'Beli Aset / Investasi', cashFlowClass: 'investing', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_invest_yield', name: 'Hasil / Jual Investasi', cashFlowClass: 'investing', txType: 'income', createdAt: '2026-12-18T00:00:00.000Z' },
  // Arus Kas Pendanaan
  { id: 'fcat_debt_in', name: 'Terima Hutang / Pelunasan', cashFlowClass: 'financing', txType: 'income', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'fcat_debt_out', name: 'Bayar Hutang / Beri Pinjaman', cashFlowClass: 'financing', txType: 'expense', createdAt: '2026-12-18T00:00:00.000Z' }
];

export function formatIdr(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

export function loadFinanceState(
  storage: StorageAdapter = defaultStorage
): FinanceState {
  const saved = storage.getItem<FinanceState | null>(FINANCE_STORAGE_KEY, null);
  if (
    !saved ||
    !Array.isArray(saved.categories) ||
    !Array.isArray(saved.transactions) ||
    !Array.isArray(saved.decisions) ||
    !Array.isArray(saved.debts)
  ) {
    return {
      categories: [...DEFAULT_FINANCE_CATEGORIES],
      transactions: [],
      decisions: [],
      debts: []
    };
  }
  return saved;
}

export function saveFinanceState(
  state: FinanceState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(FINANCE_STORAGE_KEY, state);
}

// =========================================================
// KATEGORI KEUANGAN
// =========================================================

export function addFinanceCategory(
  state: FinanceState,
  params: { name: string; cashFlowClass: CashFlowClass; txType: TransactionType | 'both' },
  now: Date = new Date()
): { ok: boolean; state: FinanceState; category?: FinanceCategory; error?: string } {
  const trimmed = params.name.trim();
  if (!trimmed) {
    return { ok: false, state, error: 'Nama kategori tidak boleh kosong.' };
  }
  const duplicate = state.categories.find(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      state,
      category: duplicate,
      error: `Kategori "${duplicate.name}" sudah ada.`
    };
  }

  const newCat: FinanceCategory = {
    id: generateId('fcat'),
    name: trimmed,
    cashFlowClass: params.cashFlowClass,
    txType: params.txType,
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    category: newCat,
    state: {
      ...state,
      categories: [...state.categories, newCat]
    }
  };
}

export function deleteFinanceCategory(
  state: FinanceState,
  categoryId: string
): { ok: boolean; state: FinanceState; error?: string } {
  const usedInTx = state.transactions.some((t) => t.categoryId === categoryId);
  const usedInDecisions = state.decisions.some((d) =>
    d.options.some((o) => o.categoryId === categoryId)
  );
  if (usedInTx || usedInDecisions) {
    return { ok: false, state, error: CATEGORY_NOT_EMPTY_ERROR };
  }
  return {
    ok: true,
    state: {
      ...state,
      categories: state.categories.filter((c) => c.id !== categoryId)
    }
  };
}

// =========================================================
// TRANSAKSI TEREALISASI & FILTER
// =========================================================

export function addTransaction(
  state: FinanceState,
  input: {
    title: string;
    type: TransactionType;
    cashFlowClass: CashFlowClass;
    categoryId: string;
    amount: number;
    date?: string;
    note?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: FinanceState; transaction?: FinanceTransaction; error?: string } {
  const title = input.title.trim();
  if (!title) return { ok: false, state, error: 'Judul transaksi wajib diisi.' };
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, state, error: 'Nominal harus lebih besar dari 0.' };
  }
  if (!state.categories.some((c) => c.id === input.categoryId)) {
    return { ok: false, state, error: 'Silakan pilih kategori.' };
  }

  const tx: FinanceTransaction = {
    id: generateId('ftx'),
    title,
    type: input.type,
    cashFlowClass: input.cashFlowClass,
    categoryId: input.categoryId,
    amount: Math.round(input.amount),
    date: input.date || getTodayIsoDate(now),
    note: (input.note ?? '').trim(),
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    transaction: tx,
    state: {
      ...state,
      transactions: [tx, ...state.transactions]
    }
  };
}

export function deleteTransaction(state: FinanceState, txId: string): FinanceState {
  return {
    ...state,
    transactions: state.transactions.filter((t) => t.id !== txId)
  };
}

export interface TransactionFilterOptions {
  preset: FinanceRangePreset;
  customStartDate?: string;
  customEndDate?: string;
  cashFlowClass?: CashFlowClass | 'all';
  type?: TransactionType | 'all';
  categoryId?: string | 'all';
  searchQuery?: string;
  now?: Date;
}

export function queryTransactions(
  state: FinanceState,
  options: TransactionFilterOptions
): FinanceTransaction[] {
  const now = options.now ?? new Date();
  const today = getTodayIsoDate(now);
  const start =
    options.preset === 'custom'
      ? options.customStartDate || '0000-01-01'
      : getFilterStartIsoDate(options.preset, now);
  const end =
    options.preset === 'custom' ? options.customEndDate || '9999-12-31' : today;

  const q = (options.searchQuery ?? '').trim().toLowerCase();

  return state.transactions
    .filter((tx) => {
      if (tx.date < start || tx.date > end) return false;
      if (
        options.cashFlowClass &&
        options.cashFlowClass !== 'all' &&
        tx.cashFlowClass !== options.cashFlowClass
      ) {
        return false;
      }
      if (options.type && options.type !== 'all' && tx.type !== options.type) {
        return false;
      }
      if (
        options.categoryId &&
        options.categoryId !== 'all' &&
        tx.categoryId !== options.categoryId
      ) {
        return false;
      }
      if (
        q &&
        !tx.title.toLowerCase().includes(q) &&
        !tx.note.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

// =========================================================
// DASHBOARD & CHART METRICS
// =========================================================

export interface DailyTrendPoint {
  date: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryAllocationItem {
  categoryId: string;
  categoryName: string;
  cashFlowClass: CashFlowClass;
  amount: number;
  percent: number;
}

export interface DashboardMetrics {
  totalIncome: number;
  totalExpense: number;
  netCashFlow: number;
  byClass: Record<CashFlowClass, { income: number; expense: number; net: number }>;
  trend: DailyTrendPoint[];
  expenseByCategory: CategoryAllocationItem[];
  incomeByCategory: CategoryAllocationItem[];
}

export function computeDashboardMetrics(
  transactions: readonly FinanceTransaction[],
  categories: readonly FinanceCategory[]
): DashboardMetrics {
  let totalIncome = 0;
  let totalExpense = 0;

  const byClass: Record<CashFlowClass, { income: number; expense: number; net: number }> = {
    operating: { income: 0, expense: 0, net: 0 },
    investing: { income: 0, expense: 0, net: 0 },
    financing: { income: 0, expense: 0, net: 0 }
  };

  const trendMap = new Map<string, { income: number; expense: number }>();
  const expenseCatMap = new Map<string, number>();
  const incomeCatMap = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
      byClass[tx.cashFlowClass].income += tx.amount;
      incomeCatMap.set(tx.categoryId, (incomeCatMap.get(tx.categoryId) ?? 0) + tx.amount);
    } else {
      totalExpense += tx.amount;
      byClass[tx.cashFlowClass].expense += tx.amount;
      expenseCatMap.set(tx.categoryId, (expenseCatMap.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const day = trendMap.get(tx.date) ?? { income: 0, expense: 0 };
    if (tx.type === 'income') day.income += tx.amount;
    else day.expense += tx.amount;
    trendMap.set(tx.date, day);
  }

  for (const key of ['operating', 'investing', 'financing'] as const) {
    byClass[key].net = byClass[key].income - byClass[key].expense;
  }

  const trend: DailyTrendPoint[] = Array.from(trendMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      income: val.income,
      expense: val.expense,
      net: val.income - val.expense
    }));

  const catLookup = new Map(categories.map((c) => [c.id, c]));
  const buildAllocation = (
    map: Map<string, number>,
    total: number
  ): CategoryAllocationItem[] =>
    Array.from(map.entries())
      .map(([catId, amount]) => {
        const cat = catLookup.get(catId);
        return {
          categoryId: catId,
          categoryName: cat?.name ?? 'Lainnya',
          cashFlowClass: cat?.cashFlowClass ?? 'operating',
          amount,
          percent: total > 0 ? Math.round((amount / total) * 1000) / 10 : 0
        };
      })
      .sort((a, b) => b.amount - a.amount);

  return {
    totalIncome,
    totalExpense,
    netCashFlow: totalIncome - totalExpense,
    byClass,
    trend,
    expenseByCategory: buildAllocation(expenseCatMap, totalExpense),
    incomeByCategory: buildAllocation(incomeCatMap, totalIncome)
  };
}

// =========================================================
// OPSI KEPUTUSAN & OPPORTUNITY COST
// =========================================================

export function createOpportunityDecision(
  state: FinanceState,
  input: {
    title: string;
    note?: string;
    options: Array<{
      title: string;
      type: TransactionType;
      cashFlowClass: CashFlowClass;
      categoryId: string;
      estimatedAmount: number;
      benefitScore: number;
      confidencePercent?: number;
      liquidityEase?: LiquidityEase;
      argument: string;
      chosen?: boolean;
    }>;
  },
  now: Date = new Date()
): { ok: boolean; state: FinanceState; decision?: OpportunityDecision; error?: string } {
  const title = input.title.trim();
  if (!title) return { ok: false, state, error: 'Judul keputusan wajib diisi.' };

  const validOptions: DecisionSubOption[] = input.options
    .filter((o) => o.title.trim().length > 0 && o.estimatedAmount >= 0)
    .map((o) => {
      const rawConf = o.confidencePercent ?? 100;
      const confidencePercent = Math.min(100, Math.max(0, Number(rawConf) || 0));
      return {
        id: generateId('opt'),
        title: o.title.trim(),
        type: o.type,
        cashFlowClass: o.cashFlowClass,
        categoryId: o.categoryId,
        estimatedAmount: Math.round(o.estimatedAmount),
        benefitScore: Number(o.benefitScore) || 0,
        confidencePercent: o.confidencePercent === undefined ? 100 : confidencePercent,
        liquidityEase: o.liquidityEase ?? 'medium',
        argument: o.argument.trim(),
        chosen: Boolean(o.chosen)
      };
    });

  if (validOptions.length < 2) {
    return {
      ok: false,
      state,
      error: 'Masukkan minimal 2 sub-keputusan/opsi untuk membandingkan opportunity cost.'
    };
  }

  const decision: OpportunityDecision = {
    id: generateId('dec'),
    title,
    date: getTodayIsoDate(now),
    options: validOptions,
    note: (input.note ?? '').trim(),
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    decision,
    state: {
      ...state,
      decisions: [decision, ...state.decisions]
    }
  };
}

export function toggleDecisionSubOption(
  state: FinanceState,
  decisionId: string,
  optionId: string
): FinanceState {
  return {
    ...state,
    decisions: state.decisions.map((d) =>
      d.id === decisionId
        ? {
            ...d,
            options: d.options.map((o) =>
              o.id === optionId ? { ...o, chosen: !o.chosen } : o
            )
          }
        : d
    )
  };
}

export function getExpectedBenefit(option: DecisionSubOption): number {
  const conf = option.confidencePercent ?? 100;
  return Math.round(option.benefitScore * (conf / 100) * 10) / 10;
}

export function computeOpportunitySummary(decision: OpportunityDecision): {
  chosenCost: number;
  chosenBenefit: number;
  chosenExpectedBenefit: number;
  bestForegoneOption: DecisionSubOption | null;
  roughOpportunityCostBenefit: number;
  roughCostDifference: number;
} {
  const chosen = decision.options.filter((o) => o.chosen);
  const foregone = decision.options.filter((o) => !o.chosen);

  const chosenCost = chosen.reduce((sum, o) => sum + o.estimatedAmount, 0);
  const chosenBenefit = chosen.reduce((sum, o) => sum + o.benefitScore, 0);
  const chosenExpectedBenefit =
    Math.round(chosen.reduce((sum, o) => sum + getExpectedBenefit(o), 0) * 10) / 10;

  const bestForegoneOption =
    foregone.length === 0
      ? null
      : [...foregone].sort(
          (a, b) => getExpectedBenefit(b) - getExpectedBenefit(a)
        )[0];

  const bestForegoneExpected = bestForegoneOption
    ? getExpectedBenefit(bestForegoneOption)
    : 0;
  const bestForegoneCost = bestForegoneOption ? bestForegoneOption.estimatedAmount : 0;

  return {
    chosenCost,
    chosenBenefit,
    chosenExpectedBenefit,
    bestForegoneOption,
    roughOpportunityCostBenefit:
      Math.round((bestForegoneExpected - chosenExpectedBenefit) * 10) / 10,
    roughCostDifference: chosenCost - bestForegoneCost
  };
}

export function deleteOpportunityDecision(
  state: FinanceState,
  decisionId: string
): FinanceState {
  return {
    ...state,
    decisions: state.decisions.filter((d) => d.id !== decisionId)
  };
}

// =========================================================
// HUTANG & PIUTANG (BUNGA DEFAULT 0% + CICILAN)
// =========================================================

export function computeDebtTotals(record: DebtRecord): {
  principal: number;
  interestAmount: number;
  totalObligation: number;
  totalPaid: number;
  remaining: number;
  isPaidOff: boolean;
} {
  const principal = Math.max(0, record.principal);
  const rate = Math.max(0, record.interestPercent || 0);
  const interestAmount = Math.round(principal * (rate / 100));
  const totalObligation = principal + interestAmount;
  const totalPaid = record.payments.reduce((sum, p) => sum + Math.max(0, p.amount), 0);
  const remaining = Math.max(0, totalObligation - totalPaid);

  return {
    principal,
    interestAmount,
    totalObligation,
    totalPaid,
    remaining,
    isPaidOff: remaining === 0
  };
}

export function addDebtRecord(
  state: FinanceState,
  input: {
    direction: DebtDirection;
    personName: string;
    principal: number;
    interestPercent?: number;
    dueDate?: string | null;
    note?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: FinanceState; record?: DebtRecord; error?: string } {
  const personName = input.personName.trim();
  if (!personName) {
    return { ok: false, state, error: 'Nama orang wajib diisi.' };
  }
  if (!Number.isFinite(input.principal) || input.principal <= 0) {
    return { ok: false, state, error: 'Nominal hutang/piutang harus lebih dari 0.' };
  }

  const record: DebtRecord = {
    id: generateId('dbt'),
    direction: input.direction,
    personName,
    principal: Math.round(input.principal),
    interestPercent:
      input.interestPercent !== undefined && input.interestPercent > 0
        ? input.interestPercent
        : 0,
    dueDate: input.dueDate ? input.dueDate : null,
    date: getTodayIsoDate(now),
    note: (input.note ?? '').trim(),
    payments: [],
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    record,
    state: {
      ...state,
      debts: [record, ...state.debts]
    }
  };
}

export function addDebtPayment(
  state: FinanceState,
  debtId: string,
  input: { amount: number; note?: string },
  now: Date = new Date()
): { ok: boolean; state: FinanceState; error?: string } {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, state, error: 'Nominal cicilan/pelunasan harus lebih dari 0.' };
  }
  const target = state.debts.find((d) => d.id === debtId);
  if (!target) return { ok: false, state, error: 'Catatan hutang tidak ditemukan.' };

  const payment = {
    id: generateId('pay'),
    amount: Math.round(input.amount),
    date: getTodayIsoDate(now),
    note: (input.note ?? '').trim()
  };

  return {
    ok: true,
    state: {
      ...state,
      debts: state.debts.map((d) =>
        d.id === debtId ? { ...d, payments: [...d.payments, payment] } : d
      )
    }
  };
}

export function deleteDebtRecord(state: FinanceState, debtId: string): FinanceState {
  return {
    ...state,
    debts: state.debts.filter((d) => d.id !== debtId)
  };
}

export interface PersonDebtSummary {
  personName: string;
  totalRemaining: number;
  totalObligation: number;
  nearestDueDate: string | null;
  records: DebtRecord[];
}

export function rekapDebtsByPerson(
  debts: readonly DebtRecord[],
  direction: DebtDirection,
  sortOrder: 'desc' | 'asc' = 'desc'
): PersonDebtSummary[] {
  const map = new Map<string, PersonDebtSummary>();

  for (const d of debts) {
    if (d.direction !== direction) continue;
    const key = d.personName.toLowerCase();
    const totals = computeDebtTotals(d);
    const existing = map.get(key);

    if (!existing) {
      map.set(key, {
        personName: d.personName,
        totalRemaining: totals.remaining,
        totalObligation: totals.totalObligation,
        nearestDueDate: !totals.isPaidOff ? d.dueDate : null,
        records: [d]
      });
    } else {
      existing.totalRemaining += totals.remaining;
      existing.totalObligation += totals.totalObligation;
      existing.records.push(d);
      if (
        !totals.isPaidOff &&
        d.dueDate &&
        (!existing.nearestDueDate || d.dueDate < existing.nearestDueDate)
      ) {
        existing.nearestDueDate = d.dueDate;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    sortOrder === 'desc'
      ? b.totalRemaining - a.totalRemaining
      : a.totalRemaining - b.totalRemaining
  );
}
