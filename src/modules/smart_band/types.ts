export interface SmartBandEntry {
  id: string;
  date: string; // YYYY-MM-DD
  steps?: number;
  activeCalories?: number;
  sleepHours?: number;
  deepSleepHours?: number;
  sleepScore?: number; // 0-100
  restingHr?: number; // bpm
  spo2?: number; // %
  stressScore?: number; // 0-100
  note?: string;
  createdAt: string;
}

export interface SmartBandGoals {
  dailyStepsTarget: number;
  dailySleepHoursTarget: number;
  bedtimeReminderHHmm: string;
}

export interface SmartBandState {
  goals: SmartBandGoals;
  entries: SmartBandEntry[];
}
