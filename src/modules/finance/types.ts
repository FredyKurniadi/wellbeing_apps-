import type { Category } from '@shared/categories/categoryService';

export type CashFlowClass = 'operating' | 'investing' | 'financing';
export type TransactionType = 'income' | 'expense';
export type FinanceRangePreset = '1d' | '1w' | '1m' | 'custom';

export interface FinanceCategory extends Category {
  cashFlowClass: CashFlowClass;
  txType: TransactionType | 'both';
}

export interface FinanceTransaction {
  id: string;
  title: string;
  type: TransactionType;
  cashFlowClass: CashFlowClass;
  categoryId: string;
  amount: number;
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
  note: string;
  createdAt: string;
}

export type LiquidityEase = 'high' | 'medium' | 'low';
export type OpportunityDiscussionStance =
  | 'setuju'
  | 'pertanyaan'
  | 'alternatif'
  | 'catatan';

export interface OpportunityDiscussionEntry {
  id: string;
  authorName: string;
  stance: OpportunityDiscussionStance;
  message: string;
  createdAt: string;
}

export interface DecisionSubOption {
  id: string;
  title: string;
  type: TransactionType;
  cashFlowClass: CashFlowClass;
  categoryId: string;
  estimatedAmount: number;
  benefitScore: number;
  /** Keyakinan opsi berhasil (0–100%, default 100) */
  confidencePercent: number;
  /** Kemudahan untuk exit / dijadikan cash kembali */
  liquidityEase: LiquidityEase;
  argument: string;
  authorName?: string;
  chosen: boolean;
}

export interface OpportunityDecision {
  id: string;
  shareId?: string;
  title: string;
  date: string;
  authorName?: string;
  options: DecisionSubOption[];
  discussions?: OpportunityDiscussionEntry[];
  note: string;
  createdAt: string;
}

export type DebtDirection = 'payable' | 'receivable';

export interface DebtPayment {
  id: string;
  amount: number;
  date: string;
  note: string;
}

export interface DebtRecord {
  id: string;
  direction: DebtDirection;
  personName: string;
  principal: number;
  /** Default 0 (%) */
  interestPercent: number;
  /** Default null (tanpa tenggat) */
  dueDate: string | null;
  date: string;
  note: string;
  payments: DebtPayment[];
  createdAt: string;
}

export interface FinanceState {
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
  decisions: OpportunityDecision[];
  debts: DebtRecord[];
}
