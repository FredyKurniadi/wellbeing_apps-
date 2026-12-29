import { describe, expect, it } from 'vitest';
import {
  createEmptyUsageTrackerState,
  formatDurationShort,
  recordAppUsageInterval,
  summarizeUsageForDate
} from './usageTrackerService';

describe('usageTrackerService', () => {
  it('mencatat sesi buka-tutup pagi & malam serta memecah sesi yang melewati pukul 12:00', () => {
    let state = createEmptyUsageTrackerState();

    // Sesi 1: 07:00 - 08:00 (pagi)
    const s1Start = new Date(2026, 11, 29, 7, 0, 0).getTime();
    const s1End = new Date(2026, 11, 29, 8, 0, 0).getTime();
    state = recordAppUsageInterval(state, {
      moduleId: 'bible_study',
      moduleTitle: 'Baca Alkitab',
      startMs: s1Start,
      endMs: s1End
    });

    // Sesi 2: 09:00 - 10:00 (pagi)
    const s2Start = new Date(2026, 11, 29, 9, 0, 0).getTime();
    const s2End = new Date(2026, 11, 29, 10, 0, 0).getTime();
    state = recordAppUsageInterval(state, {
      moduleId: 'bible_study',
      moduleTitle: 'Baca Alkitab',
      startMs: s2Start,
      endMs: s2End
    });

    // Sesi 3: 11:30 - 12:30 (melewati jam 12 siang -> pecah 30 mnt pagi + 30 mnt malam)
    const s3Start = new Date(2026, 11, 29, 11, 30, 0).getTime();
    const s3End = new Date(2026, 11, 29, 12, 30, 0).getTime();
    state = recordAppUsageInterval(state, {
      moduleId: 'notes',
      moduleTitle: 'Notes Biasa',
      startMs: s3Start,
      endMs: s3End
    });

    const summary = summarizeUsageForDate(state, '2026-12-29');
    // Pagi: 60 + 60 + 30 = 150 menit = 9000 detik
    expect(summary.totalMorningSeconds).toBe(9000);
    // Malam: 30 menit = 1800 detik
    expect(summary.totalEveningSeconds).toBe(1800);
    expect(summary.allMorningSegments).toHaveLength(3);
    expect(summary.allEveningSegments).toHaveLength(1);
    expect(summary.byModule).toHaveLength(2);
    expect(formatDurationShort(summary.totalEveningSeconds)).toBe('30 mnt');
  });

  it('membatasi penyimpanan dan estimasi waktu pakai hanya pada 3 hari terakhir', () => {
    let state = createEmptyUsageTrackerState();

    // Hari ke-1 (4 hari lalu -> harus terhapus oleh retensi 3 hari)
    state = recordAppUsageInterval(state, {
      moduleId: 'notes',
      moduleTitle: 'Notes Biasa',
      startMs: new Date(2026, 11, 25, 8, 0, 0).getTime(),
      endMs: new Date(2026, 11, 25, 10, 0, 0).getTime() // 120 mnt
    });

    // Hari ini (2026-12-29) -> 20 mnt pagi
    state = recordAppUsageInterval(state, {
      moduleId: 'bible_study',
      moduleTitle: 'Baca Alkitab',
      startMs: new Date(2026, 11, 29, 7, 0, 0).getTime(),
      endMs: new Date(2026, 11, 29, 7, 20, 0).getTime()
    });

    expect(state.segments).toHaveLength(1);
    expect(state.segments[0].date).toBe('2026-12-29');

    const summary = summarizeUsageForDate(state, '2026-12-29');
    expect(summary.recommendedMorningMinutes).toBe(20);
  });
});
