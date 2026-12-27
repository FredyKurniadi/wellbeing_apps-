import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addDebtPayment,
  addDebtRecord,
  addOpportunityDiscussion,
  addTransaction,
  computeDashboardMetrics,
  computeDebtTotals,
  computeOpportunitySummary,
  createOpportunityDecision,
  DEFAULT_FINANCE_CATEGORIES,
  deleteFinanceCategory,
  exportOpportunityToWhatsAppText,
  importOpportunityFromWhatsAppText,
  queryTransactions,
  rekapDebtsByPerson,
  toggleDecisionSubOption
} from './financeService';
import type { FinanceState } from './types';

describe('financeService', () => {
  const day18 = new Date(2026, 11, 18, 10, 0, 0);
  const emptyState: FinanceState = {
    categories: [...DEFAULT_FINANCE_CATEGORIES],
    transactions: [],
    decisions: [],
    debts: []
  };

  it('mencatat transaksi berklasifikasi arus kas, memfilter serentak, dan menghitung dashboard & trend', () => {
    let state = emptyState;
    state = addTransaction(
      state,
      {
        title: 'Gaji Desember',
        type: 'income',
        cashFlowClass: 'operating',
        categoryId: 'fcat_salary',
        amount: 10000000,
        date: '2026-12-17'
      },
      day18
    ).state;
    state = addTransaction(
      state,
      {
        title: 'Makan Siang',
        type: 'expense',
        cashFlowClass: 'operating',
        categoryId: 'fcat_food',
        amount: 50000,
        date: '2026-12-18'
      },
      day18
    ).state;
    state = addTransaction(
      state,
      {
        title: 'Beli Reksadana',
        type: 'expense',
        cashFlowClass: 'investing',
        categoryId: 'fcat_invest_buy',
        amount: 2000000,
        date: '2026-12-18'
      },
      day18
    ).state;

    // Filter semua dalam 1 minggu
    const allWeek = queryTransactions(state, { preset: '1w', now: day18 });
    expect(allWeek).toHaveLength(3);

    const metrics = computeDashboardMetrics(allWeek, state.categories);
    expect(metrics.totalIncome).toBe(10000000);
    expect(metrics.totalExpense).toBe(2050000);
    expect(metrics.netCashFlow).toBe(7950000);
    expect(metrics.expenseToIncomePercent).toBe(20.5);
    expect(metrics.byClass.operating.net).toBe(9950000);
    expect(metrics.byClass.investing.net).toBe(-2000000);
    expect(metrics.trend).toHaveLength(2); // 17 Des dan 18 Des

    // Filter khusus investing
    const investOnly = queryTransactions(state, {
      preset: '1w',
      cashFlowClass: 'investing',
      now: day18
    });
    expect(investOnly).toHaveLength(1);
    expect(investOnly[0].title).toBe('Beli Reksadana');

    // Proteksi hapus kategori yang terpakai transaksi
    const blocked = deleteFinanceCategory(state, 'fcat_food');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe(CATEGORY_NOT_EMPTY_ERROR);
  });

  it('menghitung sub-keputusan individual dan opportunity cost kasar', () => {
    const res = createOpportunityDecision(
      emptyState,
      {
        title: 'Alokasi Bonus Akhir Tahun',
        options: [
          {
            title: 'Beli Laptop Baru',
            type: 'expense',
            cashFlowClass: 'operating',
            categoryId: 'fcat_daily',
            estimatedAmount: 8000000,
            benefitScore: 70,
            argument: 'Mempercepat kerja',
            chosen: true
          },
          {
            title: 'Investasi Saham Bluechip',
            type: 'expense',
            cashFlowClass: 'investing',
            categoryId: 'fcat_invest_buy',
            estimatedAmount: 8000000,
            benefitScore: 100,
            confidencePercent: 80,
            liquidityEase: 'high',
            argument: 'Potensi return jangka panjang, cair cepat T+2',
            chosen: false
          }
        ]
      },
      day18
    );

    expect(res.ok).toBe(true);
    // Default confidence opsi 1 adalah 100%
    expect(res.decision?.options[0].confidencePercent).toBe(100);
    const summary = computeOpportunitySummary(res.decision!);
    expect(summary.chosenCost).toBe(8000000);
    expect(summary.chosenExpectedBenefit).toBe(70); // 70 * 100%
    expect(summary.bestForegoneOption?.title).toBe('Investasi Saham Bluechip');
    expect(summary.bestForegoneOption?.liquidityEase).toBe('high');
    expect(summary.roughOpportunityCostBenefit).toBe(10); // (100 * 80%) - 70 = 10

    // Toggle sub-keputusan kedua menjadi ikut dipilih
    const toggled = toggleDecisionSubOption(
      res.state,
      res.decision!.id,
      res.decision!.options[1].id
    );
    const summary2 = computeOpportunitySummary(toggled.decisions[0]);
    expect(summary2.chosenCost).toBe(16000000);
    expect(summary2.bestForegoneOption).toBeNull();
  });

  it('menghitung hutang-piutang (default 0% & bunga flat), cicilan, status lunas, dan sort per orang', () => {
    // 1. Hutang default bunga 0%, tanpa tenggat
    const d1 = addDebtRecord(
      emptyState,
      { direction: 'payable', personName: 'Budi', principal: 1000000 },
      day18
    );
    expect(d1.record?.interestPercent).toBe(0);
    expect(d1.record?.dueDate).toBeNull();

    // Cicil 400.000
    const p1 = addDebtPayment(d1.state, d1.record!.id, { amount: 400000 }, day18);
    const totals1 = computeDebtTotals(p1.state.debts[0]);
    expect(totals1.totalObligation).toBe(1000000);
    expect(totals1.remaining).toBe(600000);
    expect(totals1.isPaidOff).toBe(false);

    // 2. Hutang ke Ani dengan bunga flat 10%
    const d2 = addDebtRecord(
      p1.state,
      {
        direction: 'payable',
        personName: 'Ani',
        principal: 1000000,
        interestPercent: 10,
        dueDate: '2026-12-31'
      },
      day18
    );
    const aniTotals = computeDebtTotals(d2.record!);
    expect(aniTotals.interestAmount).toBe(100000);
    expect(aniTotals.totalObligation).toBe(1100000);

    // Rekap sort desc: Ani (1.100.000) harus di atas Budi (600.000)
    const rekap = rekapDebtsByPerson(d2.state.debts, 'payable', 'desc');
    expect(rekap.map((r) => r.personName)).toEqual(['Ani', 'Budi']);
    expect(rekap[0].totalRemaining).toBe(1100000);
    expect(rekap[1].totalRemaining).toBe(600000);

    // Lunasi Budi (sisa 600.000)
    const paidBudi = addDebtPayment(d2.state, d1.record!.id, { amount: 600000 }, day18);
    const budiFinal = computeDebtTotals(
      paidBudi.state.debts.find((d) => d.id === d1.record!.id)!
    );
    expect(budiFinal.remaining).toBe(0);
    expect(budiFinal.isPaidOff).toBe(true);
  });

  it('mengekspor dan mengimpor opsi keputusan + diskusi aman untuk WhatsApp (termasuk merge balasan)', () => {
    const created = createOpportunityDecision(
      emptyState,
      {
        title: 'Beli Kulkas Baru vs Servis',
        authorName: 'Fredy',
        options: [
          {
            title: 'Servis Kulkas Lama',
            type: 'expense',
            cashFlowClass: 'operating',
            categoryId: 'fcat_daily',
            estimatedAmount: 600000,
            benefitScore: 65,
            argument: 'Lebih hemat jangka pendek',
            chosen: true
          },
          {
            title: 'Beli Kulkas Inverter',
            type: 'expense',
            cashFlowClass: 'investing',
            categoryId: 'fcat_invest_buy',
            estimatedAmount: 4500000,
            benefitScore: 90,
            argument: 'Hemat listrik bulanan',
            chosen: false
          }
        ]
      },
      day18
    );
    expect(created.ok).toBe(true);

    const waText = exportOpportunityToWhatsAppText(created.decision!);
    expect(waText).toContain('Penulis: Fredy');
    expect(waText).toContain('[[WB-OPSI-START]]');
    expect(waText).toContain('[[WB-OPSI-END]]');

    // Simulasi akun lain (keluarga) mengimpor pesan WA tersebut, lalu membalas diskusi
    const importedByFamily = importOpportunityFromWhatsAppText(emptyState, waText, day18);
    expect(importedByFamily.ok).toBe(true);
    expect(importedByFamily.mode).toBe('created');
    expect(importedByFamily.state.decisions[0].authorName).toBe('Fredy');

    const familyReply = addOpportunityDiscussion(
      importedByFamily.state,
      importedByFamily.state.decisions[0].id,
      {
        authorName: 'Ibu',
        stance: 'pertanyaan',
        message: 'Garansi kompresor kulkas baru berapa tahun?'
      },
      day18
    );
    expect(familyReply.ok).toBe(true);

    // Kirim balik ke WA lalu akun pertama mengimpor -> ter-merge ke keputusan yang sama
    const waReplyText = exportOpportunityToWhatsAppText(familyReply.state.decisions[0]);
    const mergedBack = importOpportunityFromWhatsAppText(created.state, waReplyText, day18);
    expect(mergedBack.ok).toBe(true);
    expect(mergedBack.mode).toBe('merged');
    expect(mergedBack.state.decisions).toHaveLength(1);
    expect(mergedBack.state.decisions[0].discussions).toHaveLength(1);
    expect(mergedBack.state.decisions[0].discussions?.[0].authorName).toBe('Ibu');
  });
});
