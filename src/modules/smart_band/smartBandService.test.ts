import { describe, expect, it } from 'vitest';
import {
  analyzeSmartBandReadiness,
  calculateSmartBandPeriodAverages,
  createEmptySmartBandState,
  importSmartBandCsv,
  SMART_BAND_CSV_TEMPLATE,
  upsertSmartBandEntry
} from './smartBandService';
import { generateSmartBandAiPrompt } from './smartBandPrompt';

const fixedNow = new Date('2026-12-19T09:00:00.000Z');

describe('smartBandService & deterministic readiness', () => {
  it('mengembalikan status graceful saat data smart band kosong', () => {
    const state = createEmptySmartBandState();
    const readiness = analyzeSmartBandReadiness(state, fixedNow);
    expect(readiness.hasData).toBe(false);
    expect(readiness.readinessScore).toBeNull();
    expect(readiness.statusLabel).toBe('Tidak ada data smart band');

    const prompt = generateSmartBandAiPrompt({
      state,
      profile: null,
      workoutSummary: '- Belum ada sesi',
      userQuestion: '',
      now: fixedNow
    });
    expect(prompt).toContain('Tidak ada data smart band');
  });

  it('menghitung readiness, sleep debt, peringatan RHR/SpO2, dan rekap periode dengan akurat', () => {
    let state = createEmptySmartBandState();
    state = upsertSmartBandEntry(
      state,
      { date: '2026-12-17', steps: 8000, sleepHours: 7.5, restingHr: 60, spo2: 98, stressScore: 25 },
      fixedNow
    ).state;
    state = upsertSmartBandEntry(
      state,
      { date: '2026-12-18', steps: 7000, sleepHours: 7.5, restingHr: 61, spo2: 98, stressScore: 30 },
      fixedNow
    ).state;
    state = upsertSmartBandEntry(
      state,
      { date: '2026-12-19', steps: 5000, sleepHours: 5.5, restingHr: 70, spo2: 94, stressScore: 68 },
      fixedNow
    ).state;

    const readiness = analyzeSmartBandReadiness(state, fixedNow);
    expect(readiness.hasData).toBe(true);
    expect(readiness.sleepDebtHours7d).toBe(2); // 7.5 - 5.5
    expect(readiness.warnings.length).toBeGreaterThanOrEqual(3); // tidur <6.5, RHR naik >=5, SpO2 <95, stres >60
    expect(readiness.readinessScore).toBeLessThan(60);

    const avgs = calculateSmartBandPeriodAverages(state, fixedNow);
    expect(avgs.weekly.count).toBe(3);
    expect(avgs.weekly.avgSteps).toBe(6667);
  });

  it('mengimpor template CSV bawaan tanpa error', () => {
    const state = createEmptySmartBandState();
    const res = importSmartBandCsv(state, SMART_BAND_CSV_TEMPLATE, fixedNow);
    expect(res.ok).toBe(true);
    expect(res.importedCount).toBe(2);
    expect(res.state.entries[0].date).toBe('2026-12-19');
    expect(res.state.entries[0].steps).toBe(6200);
  });
});
