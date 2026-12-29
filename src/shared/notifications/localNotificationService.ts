import { getTodayIsoDate } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type { PlannerState } from '@modules/planner/types';

export const NOTIFICATION_PREFS_KEY = 'wellbeing_notification_prefs_v1';
export const NOTIFIED_LOG_KEY = 'wellbeing_notified_events_v1';

export type ReminderLeadMinutes = 0 | 5 | 10 | 15 | 30;

export interface NotificationPrefs {
  enabled: boolean;
  leadMinutes: ReminderLeadMinutes;
  todoDailyReminder: boolean;
  todoReminderHour: number; // 0-23, default 9
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  leadMinutes: 10,
  todoDailyReminder: true,
  todoReminderHour: 9
};

export function loadNotificationPrefs(
  storage: StorageAdapter = defaultStorage
): NotificationPrefs {
  const saved = storage.getItem<Partial<NotificationPrefs> | null>(
    NOTIFICATION_PREFS_KEY,
    null
  );
  if (!saved || typeof saved !== 'object') return { ...DEFAULT_NOTIFICATION_PREFS };
  return {
    enabled: Boolean(saved.enabled),
    leadMinutes: ([0, 5, 10, 15, 30].includes(Number(saved.leadMinutes))
      ? Number(saved.leadMinutes)
      : 10) as ReminderLeadMinutes,
    todoDailyReminder: saved.todoDailyReminder ?? true,
    todoReminderHour:
      typeof saved.todoReminderHour === 'number' &&
      saved.todoReminderHour >= 0 &&
      saved.todoReminderHour <= 23
        ? saved.todoReminderHour
        : 9
  };
}

export function saveNotificationPrefs(
  prefs: NotificationPrefs,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(NOTIFICATION_PREFS_KEY, prefs);
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function showLocalNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 800))
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag
        });
        return true;
      }
    }
    new Notification(title, { body, icon: '/icon.svg', tag });
    return true;
  } catch {
    return false;
  }
}

export interface PendingReminder {
  key: string;
  title: string;
  body: string;
}

function parseMinutesOfDay(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/**
 * Mengumpulkan notifikasi jadwal & todo yang waktunya tiba dan belum pernah dikirim (deduplikasi per hari).
 */
export function collectDuePlannerReminders(
  plannerState: PlannerState,
  prefs: NotificationPrefs,
  now: Date = new Date(),
  storage: StorageAdapter = defaultStorage
): PendingReminder[] {
  if (!prefs.enabled) return [];

  const todayIso = getTodayIsoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const notifiedMap = storage.getItem<Record<string, string>>(NOTIFIED_LOG_KEY, {}) ?? {};
  const reminders: PendingReminder[] = [];

  for (const s of plannerState.schedules) {
    if (s.status !== 'scheduled' || s.date !== todayIso) continue;
    const startMin = parseMinutesOfDay(s.startTime);
    if (startMin === null) continue;

    const diff = startMin - nowMinutes;
    // Trigger jika masuk jendela pengingat (misal <= 10 menit sebelum mulai hingga 15 menit setelah mulai)
    if (diff <= prefs.leadMinutes && diff >= -15) {
      const key = `sched:${s.id}:${s.date}:${s.startTime}`;
      if (!notifiedMap[key]) {
        const whenText =
          diff > 0
            ? `Dimulai ${diff} menit lagi (${s.startTime}–${s.endTime})`
            : diff === 0
              ? `Dimulai sekarang (${s.startTime}–${s.endTime})`
              : `Sudah dimulai (${s.startTime}–${s.endTime})`;
        reminders.push({
          key,
          title: `Jadwal: ${s.title}`,
          body: s.note ? `${whenText} · ${s.note}` : whenText
        });
      }
    }
  }

  if (prefs.todoDailyReminder && now.getHours() >= prefs.todoReminderHour) {
    const activeTodos = plannerState.todos.filter((t) => t.status === 'active');
    if (activeTodos.length > 0) {
      const key = `todo_daily:${todayIso}`;
      if (!notifiedMap[key]) {
        const highCount = activeTodos.filter((t) => t.priority === 'high').length;
        reminders.push({
          key,
          title: `Pengingat Todo (${activeTodos.length} Aktif)`,
          body:
            highCount > 0
              ? `Ada ${highCount} todo prioritas tinggi & ${activeTodos.length - highCount} lainnya menunggu dikerjakan.`
              : `Ada ${activeTodos.length} todo aktif di daftar Anda hari ini.`
        });
      }
    }
  }

  if (reminders.length > 0) {
    const nextMap: Record<string, string> = {};
    // Bersihkan log lama (> 3 hari) agar storage tetap ringan
    for (const [k, dateVal] of Object.entries(notifiedMap)) {
      if (dateVal >= todayIso.slice(0, 7)) {
        nextMap[k] = dateVal;
      }
    }
    for (const r of reminders) {
      nextMap[r.key] = todayIso;
    }
    storage.setItem(NOTIFIED_LOG_KEY, nextMap);
  }

  return reminders;
}

export async function triggerDuePlannerNotifications(
  plannerState: PlannerState,
  now: Date = new Date(),
  storage: StorageAdapter = defaultStorage
): Promise<number> {
  const prefs = loadNotificationPrefs(storage);
  if (!prefs.enabled) return 0;
  if (!isNotificationSupported() || Notification.permission !== 'granted') return 0;

  const due = collectDuePlannerReminders(plannerState, prefs, now, storage);
  let sent = 0;
  for (const item of due) {
    const ok = await showLocalNotification(item.title, item.body, item.key);
    if (ok) sent++;
  }
  return sent;
}
