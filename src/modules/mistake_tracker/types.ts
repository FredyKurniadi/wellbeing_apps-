export interface MistakeDefinition {
  id: string;
  title: string;
  category: string;
  note?: string;
  createdAt: string;
}

export interface MistakeDailyLog {
  id: string;
  mistakeId: string;
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
  count: number;
  note: string;
  updatedAt: string;
}

export interface MistakeReminderSettings {
  enabled: boolean;
  /** Format HH:mm, default 21:00 (Doa Malam & Pengakuan Dosa) */
  reminderTime: string;
  /** Jadwal Doa & Renungan Pagi */
  morningEnabled?: boolean;
  /** Format HH:mm, default 06:00 */
  morningTime?: string;
  /** Sumber bahan renungan pagi */
  devotionSource?: string;
  customDevotionSource?: string;
  /** Tanggal YYYY-MM-DD terakhir kali evaluasi malam ditandai selesai */
  lastReviewedDate?: string;
}

export interface MistakeTrackerState {
  definitions: MistakeDefinition[];
  logs: MistakeDailyLog[];
  reminder: MistakeReminderSettings;
}

export interface MistakeStatRow {
  definition: MistakeDefinition;
  todayCount: number;
  weekCount: number;
  monthCount: number;
  totalCount: number;
}
