import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  addDailyCheckRecord,
  addMonthlyEvalRecord,
  createEmptySharedProfileState,
  loadSharedProfileState,
  saveSharedProfileState,
  updateSchedulePreference,
  updateSharedProfileCore
} from './profileService';

const fixedNow = new Date('2026-12-19T08:00:00.000Z');

describe('shared profileService', () => {
  it('menyimpan profil inti, log harian (memperbarui berat), dan log bulanan', () => {
    const storage = new MemoryStorageAdapter();
    let state = createEmptySharedProfileState();

    const updated = updateSharedProfileCore(
      state,
      {
        birthDate: '1997-06-15',
        gender: 'male',
        heightCm: 173,
        weightKg: 70,
        fitnessLevel: 'intermediate',
        primaryGoal: 'fat_loss',
        injuries: ['lutut'],
        healthConditions: ['maag_gerd'],
        medicalNotes: 'Hindari kopi saat perut kosong'
      },
      fixedNow
    );
    expect(updated.ok).toBe(true);
    expect(updated.state.core?.age).toBe(29);
    expect(updated.state.core?.birthDate).toBe('1997-06-15');
    state = updated.state;

    state = addDailyCheckRecord(
      state,
      { date: '2026-12-19', weightKg: 69.5, sleepHours: 7.5, energyLevel: 4, notes: 'Segar' },
      fixedNow
    );
    expect(state.dailyLogs).toHaveLength(1);
    expect(state.core?.weightKg).toBe(69.5);

    state = addMonthlyEvalRecord(
      state,
      { date: '2026-12-19', weightKg: 69.5, waistCm: 82, evaluationNote: 'Turun 1 kg bulan ini' },
      fixedNow
    );
    expect(state.monthlyLogs).toHaveLength(1);
    expect(state.monthlyLogs[0].monthKey).toBe('2026-12');

    state = updateSchedulePreference(state, 'pref_daily_checkin', { preferredTime: '21:00' });
    saveSharedProfileState(state, storage);

    const reloaded = loadSharedProfileState(storage);
    expect(reloaded.core?.healthConditions).toContain('maag_gerd');
    expect(reloaded.schedulePreferences[0].preferredTime).toBe('21:00');
  });

  it('memvalidasi dan menyimpan link folder Google Drive pribadi secara lokal', () => {
    const state = createEmptySharedProfileState();
    const invalid = updateSharedProfileCore(
      state,
      {
        birthDate: '1997-06-15',
        gender: 'male',
        heightCm: 173,
        weightKg: 70,
        fitnessLevel: 'beginner',
        primaryGoal: 'stamina',
        injuries: [],
        healthConditions: [],
        medicalNotes: '',
        personalDriveFolderUrl: 'drive.google.com/invalid'
      },
      fixedNow
    );
    expect(invalid.ok).toBe(false);

    const valid = updateSharedProfileCore(
      state,
      {
        birthDate: '1997-06-15',
        gender: 'male',
        heightCm: 173,
        weightKg: 70,
        fitnessLevel: 'beginner',
        primaryGoal: 'stamina',
        injuries: [],
        healthConditions: [],
        medicalNotes: '',
        personalDriveFolderUrl: 'https://drive.google.com/drive/folders/abc123'
      },
      fixedNow
    );
    expect(valid.ok).toBe(true);
    expect(valid.state.core?.personalDriveFolderUrl).toBe(
      'https://drive.google.com/drive/folders/abc123'
    );
  });
});
