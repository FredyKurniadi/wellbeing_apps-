import { useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  ExternalLink,
  HardDrive,
  HelpCircle,
  History,
  MessageSquarePlus,
  Moon,
  PlaySquare,
  Settings2,
  Sparkles,
  Sun,
  Sunrise,
  Sunset
} from 'lucide-react';
import { appModuleRegistry, type FeatureModule } from '@core/moduleRegistry';
import { AccountFeedbackModal } from '@core/AccountFeedbackModal';
import {
  isFirebaseConfigured,
  subscribeFirebaseAuth,
  type AuthUserSession
} from '@core/authAndFeedbackService';
import {
  claimHourlyAutoUpdateSlot,
  triggerVercelUpdateOpen
} from '@core/autoUpdateService';
import { subscribeMyGameDitoRooms } from '@modules/games/gameDitoFirestoreService';
import { showLocalNotification } from '@shared/notifications/localNotificationService';
import { BackupModal } from '@core/BackupModal';
import { redeemQuranAccessCode } from '@core/quranQrAccessService';
import { APP_VERSION } from '@core/changelog';
import { ChangelogModal } from '@core/ChangelogModal';
import { GuideModal } from '@core/GuideModal';
import { InboxModal } from '@core/InboxModal';
import {
  countUnreadInbox,
  fetchRemoteReleaseFeed,
  loadInboxState,
  markAllInboxRead,
  markInboxMessageRead,
  mergeRemoteReleases,
  saveInboxState,
  type InboxState
} from '@core/inboxService';
import { SupportAndTutorialsModal } from '@core/SupportAndTutorialsModal';
import { InviteButton } from '@core/InviteButton';
import { TutorialOverlay } from '@core/TutorialOverlay';
import { computeBibleDebtAndPoints, loadBibleState } from '@modules/bible_study/bibleService';
import { isEveningReminderDue, loadMistakeTrackerState } from '@modules/mistake_tracker/mistakeTrackerService';
import { isScheduleOverdue, loadPlannerState } from '@modules/planner/plannerService';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import { triggerDuePlannerNotifications } from '@shared/notifications/localNotificationService';
import {
  BIBLE_ROUTINE_STEPS,
  EVENING_ROUTINE_STEPS,
  MORNING_ROUTINE_STEPS,
  getCompletedStepsForDate,
  isRoutinePeriodComplete,
  loadDailyRoutineState,
  syncDailyRoutinesToPlanner,
  toggleRoutineStepDone,
  updateDailyRoutineSettings,
  type DailyRoutineState,
  type RoutineStepDef
} from '@shared/routine/dailyRoutineService';
import {
  clearCachedDriveToken,
  isGoogleDriveSyncConfigured,
  loadCachedDriveToken,
  loadDriveSyncMeta,
  saveDriveSyncMeta,
  syncWithGoogleDrive
} from '@shared/storage/googleDriveSyncService';
import {
  clearTutorialStorage,
  setTutorialStorageMode
} from '@shared/storage/storageAdapter';
import {
  applyThemeToDocument,
  loadThemeMode,
  saveThemeMode,
  toggleThemeMode,
  type ThemeMode
} from '@shared/theme/themeService';
import { AppUsageCard } from '@shared/usage/AppUsageCard';
import {
  loadUsageTrackerState,
  recordAppUsageInterval,
  saveUsageTrackerState,
  type UsageTrackerState
} from '@shared/usage/usageTrackerService';

clearTutorialStorage();

export function AppShell() {
  const modules = appModuleRegistry.getAll();
  const [selectedModuleId, setSelectedModuleId] = useState<string>('hub');
  const [backupOpen, setBackupOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [tutorialOverlayOpen, setTutorialOverlayOpen] = useState(false);
  const [tutorialStepIndex, setTutorialStepIndex] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [usageState, setUsageState] = useState<UsageTrackerState>(() =>
    loadUsageTrackerState()
  );
  const [inboxState, setInboxState] = useState<InboxState>(() => loadInboxState());
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxChecking, setInboxChecking] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authSession, setAuthSession] = useState<AuthUserSession | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(() =>
    loadCachedDriveToken()
  );
  const [driveSyncNotice, setDriveSyncNotice] = useState<
    'needs_reauth' | 'conflict' | null
  >(null);
  const [pendingGameInviteCount, setPendingGameInviteCount] = useState(0);
  const notifiedGameInvitesRef = useRef<Set<string>>(new Set());
  const unreadInboxCount = countUnreadInbox(inboxState);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    return subscribeFirebaseAuth((s) => setAuthSession(s));
  }, []);

  useEffect(() => {
    const email = authSession?.email?.trim().toLowerCase();
    if (!email || !isFirebaseConfigured()) {
      setPendingGameInviteCount(0);
      return;
    }
    return subscribeMyGameDitoRooms(email, (rooms) => {
      const pending = rooms.filter((r) =>
        r.players.some((p) => p.email === email && p.inviteStatus === 'pending')
      );
      setPendingGameInviteCount(pending.length);
      for (const inv of pending) {
        if (!notifiedGameInvitesRef.current.has(inv.id)) {
          notifiedGameInvitesRef.current.add(inv.id);
          void showLocalNotification(
            'Undangan Game Dito',
            `${inv.hostName} mengundangmu bermain Game Dito. Ketuk untuk bergabung!`,
            `game-dito-invite-${inv.id}`
          );
        }
      }
    });
  }, [authSession?.email]);

  useEffect(() => {
    saveInboxState(inboxState);
  }, [inboxState]);

  const handleCheckRemoteUpdates = async () => {
    setInboxChecking(true);
    const feed = await fetchRemoteReleaseFeed();
    if (feed) {
      setInboxState((prev) => mergeRemoteReleases(prev, feed).state);
    }
    setInboxChecking(false);
  };

  useEffect(() => {
    void handleCheckRemoteUpdates();
  }, []);

  // Sinkronisasi otomatis 2 arah (saat buka, kembali aktif, & tiap 30 detik saat terbuka)
  useEffect(() => {
    if (tutorialActive || !isGoogleDriveSyncConfigured()) return;

    const runAutoSyncCycle = async () => {
      const meta = loadDriveSyncMeta();
      if (!meta.autoSyncEnabled) {
        setDriveSyncNotice(null);
        return;
      }

      const token = driveAccessToken ?? loadCachedDriveToken();
      if (!token) {
        setDriveSyncNotice('needs_reauth');
        return;
      }
      if (token !== driveAccessToken) {
        setDriveAccessToken(token);
      }

      const res = await syncWithGoogleDrive({ accessToken: token });
      if (!res.ok && res.error?.includes('401')) {
        clearCachedDriveToken();
        setDriveAccessToken(null);
        setDriveSyncNotice('needs_reauth');
        return;
      }
      if (res.action === 'conflict') {
        setDriveSyncNotice('conflict');
        return;
      }
      if (res.ok) {
        setDriveSyncNotice(null);
        if (res.action === 'pull_remote') {
          setRefreshTick((t) => t + 1);
        }
      }
    };

    void runAutoSyncCycle();
    const pollTimer = window.setInterval(() => {
      if (typeof navigator === 'undefined' || navigator.onLine) {
        void runAutoSyncCycle();
      }
    }, 30_000);

    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void runAutoSyncCycle();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [tutorialActive, driveAccessToken]);

  // Catat perubahan data lokal & auto-sync cepat (1.5 detik + flush saat pindah app di HP)
  useEffect(() => {
    if (tutorialActive) return;
    let debounceTimer: number | null = null;
    let hasPendingUpload = false;

    const flushUpload = () => {
      if (!hasPendingUpload) return;
      const meta = loadDriveSyncMeta();
      const token = driveAccessToken ?? loadCachedDriveToken();
      if (!meta.autoSyncEnabled || !token) return;
      hasPendingUpload = false;
      void syncWithGoogleDrive({ accessToken: token }).then((res) => {
        if (!res.ok && res.error?.includes('401')) {
          clearCachedDriveToken();
          setDriveAccessToken(null);
          setDriveSyncNotice('needs_reauth');
          return;
        }
        if (res.action === 'conflict') {
          setDriveSyncNotice('conflict');
          return;
        }
        if (res.ok) {
          setDriveSyncNotice(null);
          if (res.action === 'pull_remote') {
            setRefreshTick((t) => t + 1);
          }
        }
      });
    };

    const handleLocalChange = () => {
      const meta = loadDriveSyncMeta();
      const nextMeta = {
        ...meta,
        lastLocalChangeAt: new Date().toISOString()
      };
      saveDriveSyncMeta(nextMeta);

      const token = driveAccessToken ?? loadCachedDriveToken();
      if (!meta.autoSyncEnabled || !token) {
        if (meta.autoSyncEnabled && !token) {
          setDriveSyncNotice('needs_reauth');
        }
        return;
      }
      hasPendingUpload = true;
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(flushUpload, 1500);
    };

    const handlePageHide = () => {
      if (debounceTimer) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      flushUpload();
    };

    const handleVisHide = () => {
      if (document.visibilityState === 'hidden') {
        handlePageHide();
      }
    };

    window.addEventListener('wellbeing-local-data-changed', handleLocalChange);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisHide);
    return () => {
      window.removeEventListener('wellbeing-local-data-changed', handleLocalChange);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisHide);
      if (debounceTimer) window.clearTimeout(debounceTimer);
    };
  }, [tutorialActive, driveAccessToken]);

  // Auto-redeem QR / kode akses 1 jam jika dibuka melalui tautan ?quran_pass=
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const passParam = params.get('quran_pass');
    if (!passParam) return;
    void redeemQuranAccessCode(passParam).then((res) => {
      const url = new URL(window.location.href);
      url.searchParams.delete('quran_pass');
      window.history.replaceState(window.history.state, '', url.toString());
      if (res.ok) {
        setSelectedModuleId('books');
      } else if (res.error) {
        window.alert(res.error);
      }
    });
  }, []);

  // Pengingat notifikasi lokal untuk Jadwal & Todo saat aplikasi terbuka / berjalan di latar belakang PWA
  useEffect(() => {
    const checkReminders = () => {
      void triggerDuePlannerNotifications(loadPlannerState());
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-buka tautan Vercel maksimal 1 kali per jam agar pengguna tidak ketinggalan versi
  const isAutoUpdatingRef = useRef(false);
  useEffect(() => {
    if (tutorialActive) return;

    const tryAutoOpen = async () => {
      if (isAutoUpdatingRef.current) return;
      const nowMs = Date.now();
      if (!claimHourlyAutoUpdateSlot(nowMs)) return;

      isAutoUpdatingRef.current = true;
      try {
        await triggerVercelUpdateOpen({ nowMs });
      } finally {
        isAutoUpdatingRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void tryAutoOpen();
      }
    };

    void tryAutoOpen();
    const hourlyCheckTimer = window.setInterval(() => {
      void tryAutoOpen();
    }, 60_000);

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(hourlyCheckTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [tutorialActive]);
  const activeUsageRef = useRef<{ moduleId: string; startMs: number } | null>(null);
  const navStateRef = useRef({
    selectedModuleId,
    guideOpen,
    backupOpen,
    changelogOpen,
    tutorialOverlayOpen
  });
  navStateRef.current = {
    selectedModuleId,
    guideOpen,
    backupOpen,
    changelogOpen,
    tutorialOverlayOpen
  };

  useEffect(() => {
    applyThemeToDocument(themeMode);
    saveThemeMode(themeMode);
  }, [themeMode]);

  // Pelacak waktu buka-tutup per aplikasi (otomatis simpan saat pindah modul / tutup / background)
  useEffect(() => {
    const flushUsage = () => {
      const active = activeUsageRef.current;
      if (!active || active.moduleId === 'hub') return;
      const nowMs = Date.now();
      if (nowMs - active.startMs >= 1000) {
        const modTitle =
          modules.find((m) => m.id === active.moduleId)?.title ?? active.moduleId;
        setUsageState((prev) => {
          const next = recordAppUsageInterval(prev, {
            moduleId: active.moduleId,
            moduleTitle: modTitle,
            startMs: active.startMs,
            endMs: nowMs
          });
          saveUsageTrackerState(next);
          return next;
        });
      }
      activeUsageRef.current = null;
    };

    // Flush sesi modul sebelumnya, lalu mulai sesi baru jika bukan 'hub'
    flushUsage();
    if (selectedModuleId !== 'hub') {
      activeUsageRef.current = { moduleId: selectedModuleId, startMs: Date.now() };
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushUsage();
      } else if (navStateRef.current.selectedModuleId !== 'hub') {
        activeUsageRef.current = {
          moduleId: navStateRef.current.selectedModuleId,
          startMs: Date.now()
        };
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushUsage);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushUsage);
      flushUsage();
    };
  }, [selectedModuleId, modules]);

  // Sinkronkan tombol/gestur Back Android (Capacitor + Browser)
  useEffect(() => {
    window.history.replaceState({ moduleId: 'hub' }, '', '#hub');
    const handlePopState = (event: PopStateEvent) => {
      const nextId =
        event.state && typeof event.state.moduleId === 'string'
          ? event.state.moduleId
          : 'hub';
      setSelectedModuleId(nextId);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', handlePopState);
    const handleOpenEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ moduleId?: string }>).detail;
      if (detail?.moduleId) {
        window.history.replaceState(
          { moduleId: detail.moduleId },
          '',
          `#${detail.moduleId}`
        );
        setSelectedModuleId(detail.moduleId);
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('wellbeing:open-module', handleOpenEvent);

    let capListenerHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      void CapApp.addListener('backButton', () => {
        const cur = navStateRef.current;
        if (cur.tutorialOverlayOpen) {
          setTutorialOverlayOpen(false);
          return;
        }
        if (cur.changelogOpen) {
          setChangelogOpen(false);
          return;
        }
        if (cur.guideOpen) {
          setGuideOpen(false);
          return;
        }
        if (cur.backupOpen) {
          setBackupOpen(false);
          return;
        }
        const backEvent = new CustomEvent('wellbeing:back', { cancelable: true });
        window.dispatchEvent(backEvent);
        if (backEvent.defaultPrevented) {
          return;
        }
        if (cur.selectedModuleId !== 'hub') {
          setSelectedModuleId('hub');
          window.history.replaceState({ moduleId: 'hub' }, '', '#hub');
          window.scrollTo({ top: 0 });
          return;
        }
        void CapApp.exitApp();
      }).then((h) => {
        capListenerHandle = h;
      });
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('wellbeing:open-module', handleOpenEvent);
      if (capListenerHandle) {
        void capListenerHandle.remove();
      }
    };
  }, []);

  const currentModule =
    selectedModuleId === 'hub'
      ? undefined
      : appModuleRegistry.getById(selectedModuleId);

  const ActiveComponent = currentModule?.Component;
  const isHome = !currentModule;

  const handleOpenModule = (id: string) => {
    if (id === selectedModuleId) return;
    if (selectedModuleId === 'hub') {
      window.history.pushState({ moduleId: id }, '', `#${id}`);
    } else {
      window.history.replaceState({ moduleId: id }, '', `#${id}`);
    }
    setSelectedModuleId(id);
    window.scrollTo({ top: 0 });
  };

  const handleBackToHub = () => {
    setSelectedModuleId('hub');
    window.history.replaceState({ moduleId: 'hub' }, '', '#hub');
    window.scrollTo({ top: 0 });
  };

  const handleStartTutorial = (targetModuleId: string = selectedModuleId) => {
    setTutorialStorageMode(true);
    setSelectedModuleId(targetModuleId);
    setTutorialActive(true);
    setTutorialStepIndex(0);
    setTutorialOverlayOpen(true);
    setRefreshTick((t) => t + 1);
  };

  const handleExitTutorial = () => {
    setTutorialStorageMode(false);
    setTutorialOverlayOpen(false);
    setTutorialActive(false);
    setSelectedModuleId('hub');
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-slate-50 md:max-w-3xl lg:max-w-5xl dark:bg-slate-950">
      {/* Top Bar: Ringkas & Kontekstual dengan batas atas aman (Safe Area) */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-3 pb-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 ${
          Capacitor.isNativePlatform()
            ? 'pt-[max(env(safe-area-inset-top),1rem)]'
            : 'pt-[max(env(safe-area-inset-top),0.625rem)]'
        }`}
      >
        {isHome ? (
          <div className="min-w-0 pl-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Wellbeing Hub
            </p>
            <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
              Beranda Aplikasi
            </h1>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={handleBackToHub}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
              aria-label="Kembali ke Beranda"
              title="Kembali ke Beranda"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-100">
              {currentModule.title}
            </h1>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1.5">
          {isHome && (
            <>
              <button
                type="button"
                data-tutorial="theme-btn"
                onClick={() => setThemeMode((m) => toggleThemeMode(m))}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
                aria-label="Ganti Tema Light atau Dark"
                title={themeMode === 'dark' ? 'Switch ke Light Mode' : 'Switch ke Dark Mode'}
              >
                {themeMode === 'dark' ? (
                  <Sun className="h-5 w-5 text-amber-400" />
                ) : (
                  <Moon className="h-5 w-5 text-slate-700" />
                )}
              </button>
              <button
                type="button"
                data-tutorial="backup-btn"
                onClick={() => setBackupOpen(true)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
                aria-label="Backup dan Pulihkan Data"
                title="Export / Import Data"
              >
                <HardDrive className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setInboxOpen(true)}
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
                aria-label="Inbox & Notifikasi Update"
                title="Inbox & Update"
              >
                <Bell className="h-5 w-5" />
                {unreadInboxCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 py-0.5 text-[10px] font-extrabold text-white">
                    {unreadInboxCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                data-tutorial="version-btn"
                onClick={() => setChangelogOpen(true)}
                className="flex h-11 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label="Cek Versi dan Riwayat Update"
                title="Cek Versi & Update"
              >
                <History className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>v{APP_VERSION}</span>
              </button>
            </>
          )}

          {!isHome && (
            <button
              type="button"
              onClick={() => handleStartTutorial(selectedModuleId)}
              className="flex h-11 shrink-0 items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 active:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              title="Coba Tutorial Aplikasi Ini"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Tutorial</span>
            </button>
          )}

          <button
            type="button"
            data-tutorial="guide-btn"
            onClick={() => setGuideOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:active:bg-slate-700"
            aria-label="Panduan Penggunaan"
            title="Panduan"
          >
            <HelpCircle className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Banner Status Sinkronisasi Drive (jika butuh re-login atau ada konflik 2 perangkat) */}
      {!tutorialActive && driveSyncNotice && (
        <button
          type="button"
          onClick={() => setBackupOpen(true)}
          className="flex items-center justify-between gap-2 bg-amber-600 px-3 py-2 text-left text-[11px] font-bold text-white active:bg-amber-700"
        >
          <span className="truncate">
            {driveSyncNotice === 'conflict'
              ? '⚠️ Data HP & Google Drive berbeda — Ketuk untuk pilih sumber sinkron'
              : '🔄 Sesi Google Drive berakhir — Ketuk untuk lanjutkan Auto-Sync'}
          </span>
          <span className="shrink-0 rounded-md bg-white/20 px-2 py-0.5 text-[10px]">
            Buka
          </span>
        </button>
      )}

      {/* Banner Mode Tutorial Terisolasi */}
      {tutorialActive && (
        <div
          data-tutorial="tutorial-banner"
          className="flex items-center justify-between gap-2 bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white"
        >
          <span className="truncate">
            Mode Tutorial (data terpisah &amp; terhapus saat keluar)
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTutorialOverlayOpen(true)}
              className="rounded-lg bg-emerald-800 px-2 py-1 text-[10px] font-bold"
            >
              Sorot
            </button>
            <button
              type="button"
              onClick={handleExitTutorial}
              className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-emerald-800"
            >
              Keluar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className="flex-1 px-4 pb-24 pt-4"
        data-tutorial="module-content"
        key={refreshTick}
      >
        {ActiveComponent ? (
          <ActiveComponent />
        ) : (
          <HubView
            modules={modules}
            themeMode={themeMode}
            usageState={usageState}
            onSelectModule={handleOpenModule}
            onToggleTheme={() => setThemeMode((m) => toggleThemeMode(m))}
            onOpenBackup={() => setBackupOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenSupport={() => setSupportOpen(true)}
            onOpenInbox={() => setInboxOpen(true)}
            onOpenAccount={() => setAccountOpen(true)}
            authSession={authSession}
            unreadInboxCount={unreadInboxCount}
            pendingGameInviteCount={pendingGameInviteCount}
            onStartTutorial={() => handleStartTutorial('hub')}
          />
        )}
      </main>

      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        onImported={() => setRefreshTick((t) => t + 1)}
        driveAccessToken={driveAccessToken}
        onDriveAccessTokenChange={setDriveAccessToken}
      />

      <ChangelogModal
        open={changelogOpen}
        onClose={() => setChangelogOpen(false)}
      />

      <InboxModal
        open={inboxOpen}
        onClose={() => setInboxOpen(false)}
        inbox={inboxState}
        checking={inboxChecking}
        onCheckUpdates={() => void handleCheckRemoteUpdates()}
        onMarkRead={(id) => setInboxState((prev) => markInboxMessageRead(prev, id))}
        onMarkAllRead={() => setInboxState((prev) => markAllInboxRead(prev))}
      />

      <SupportAndTutorialsModal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
      />

      <AccountFeedbackModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        session={authSession}
        onSessionChange={setAuthSession}
      />

      <GuideModal
        open={guideOpen}
        activeModuleId={selectedModuleId}
        onClose={() => setGuideOpen(false)}
      />

      <TutorialOverlay
        open={tutorialOverlayOpen}
        moduleId={selectedModuleId}
        stepIndex={tutorialStepIndex}
        onStepChange={(idx) => setTutorialStepIndex(idx)}
        onCloseVisualOnly={() => setTutorialOverlayOpen(false)}
        onExitAndWipe={handleExitTutorial}
      />
    </div>
  );
}

interface HubViewProps {
  modules: readonly FeatureModule[];
  themeMode: ThemeMode;
  usageState: UsageTrackerState;
  onSelectModule: (id: string) => void;
  onToggleTheme: () => void;
  onOpenBackup: () => void;
  onOpenGuide: () => void;
  onOpenSupport: () => void;
  onOpenInbox: () => void;
  onOpenAccount: () => void;
  authSession: AuthUserSession | null;
  unreadInboxCount: number;
  pendingGameInviteCount: number;
  onStartTutorial: () => void;
}

function HubView({
  modules,
  themeMode,
  usageState,
  onSelectModule,
  onToggleTheme,
  onOpenBackup,
  onOpenGuide,
  onOpenSupport,
  onOpenInbox,
  onOpenAccount,
  authSession,
  unreadInboxCount,
  pendingGameInviteCount,
  onStartTutorial
}: HubViewProps) {
  const [routineState, setRoutineState] = useState<DailyRoutineState>(() =>
    loadDailyRoutineState()
  );
  const [routineExpanded, setRoutineExpanded] = useState(false);
  const [routineSettingsOpen, setRoutineSettingsOpen] = useState(false);
  const [routineViewTab, setRoutineViewTab] = useState<'morning' | 'evening'>(() =>
    new Date().getHours() < 15 ? 'morning' : 'evening'
  );

  useEffect(() => {
    syncDailyRoutinesToPlanner(routineState);
  }, [routineState]);

  const todayIso = getTodayIsoDate();
  const completedSteps = getCompletedStepsForDate(routineState, todayIso);

  const notificationCounts = useMemo<Record<string, number>>(() => {
    const now = new Date();
    const mistakeDue = isEveningReminderDue(loadMistakeTrackerState(), now) ? 1 : 0;
    const bibleDue = computeBibleDebtAndPoints(loadBibleState(), now).reminderDueToday ? 1 : 0;
    const plannerState = loadPlannerState();
    const plannerDue =
      plannerState.schedules.filter(
        (s) =>
          s.status === 'scheduled' &&
          (isScheduleOverdue(s, now) || s.date === todayIso)
      ).length +
      plannerState.todos.filter(
        (t) => t.status === 'active' && t.priority === 'high'
      ).length;

    return {
      mistake_tracker: mistakeDue,
      bible_study: bibleDue,
      planner: plannerDue,
      games: pendingGameInviteCount
    };
  }, [routineState, todayIso, pendingGameInviteCount]);

  const handleToggleRoutineStep = (stepId: string) => {
    setRoutineState((prev) => toggleRoutineStepDone(prev, stepId, todayIso));
  };

  const handleOpenRoutineTarget = (step: RoutineStepDef) => {
    if (!step.targetModuleId) return;
    if (step.targetModuleId === 'bible_study' && step.targetTab && typeof window !== 'undefined') {
      window.sessionStorage.setItem('wellbeing_bible_target_tab', step.targetTab);
    }
    onSelectModule(step.targetModuleId);
  };

  const morningDoneCount = MORNING_ROUTINE_STEPS.filter((s) =>
    completedSteps.has(s.id)
  ).length;
  const eveningDoneCount = EVENING_ROUTINE_STEPS.filter((s) =>
    completedSteps.has(s.id)
  ).length;
  const bibleDone = isRoutinePeriodComplete(routineState, 'bible', todayIso);

  return (
    <div className="space-y-5">
      {/* Banner Ringkas */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-sky-300">Offline-First • Lokal di HP</p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onStartTutorial}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 active:bg-emerald-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Coba Tutorial</span>
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-sky-200 active:bg-slate-700"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Cara Pakai</span>
            </button>
          </div>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
          Pilih aplikasi di bawah untuk membukanya secara fokus dan terpisah.
        </p>
      </div>

      {pendingGameInviteCount > 0 && (
        <button
          type="button"
          onClick={() => onSelectModule('games')}
          className="flex w-full items-center justify-between gap-2 rounded-2xl border border-fuchsia-300 bg-fuchsia-50 px-3.5 py-2.5 text-left text-xs text-fuchsia-950 shadow-xs active:bg-fuchsia-100 dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200"
        >
          <span className="font-bold">
            Ada {pendingGameInviteCount} undangan bermain Game Dito! Ketuk untuk Accept &amp; Main.
          </span>
          <span className="shrink-0 rounded-lg bg-fuchsia-600 px-2.5 py-1 text-[11px] font-bold text-white">
            Buka
          </span>
        </button>
      )}

      {/* Todo Pagi, Baca Alkitab & Todo Malam (Terpusat di Beranda, default diperkecil) */}
      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRoutineExpanded((v) => !v)}
            className="min-w-0 flex-1 text-left"
          >
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Rutinitas Hari Ini
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Pagi {morningDoneCount}/{MORNING_ROUTINE_STEPS.length} · Malam {eveningDoneCount}/
              {EVENING_ROUTINE_STEPS.length} · Alkitab {bibleDone ? '✓' : '○'}
            </p>
          </button>
          <div className="flex shrink-0 items-center gap-1.5">
            {routineExpanded && (
              <button
                type="button"
                onClick={() => setRoutineSettingsOpen((v) => !v)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>Atur Jam</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setRoutineExpanded((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 active:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              <span>{routineExpanded ? 'Tutup' : 'Buka'}</span>
              {routineExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {routineExpanded && (
          <>
            {routineSettingsOpen && (
          <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900/60 dark:bg-sky-950/30">
            <p className="text-[11px] font-bold text-sky-900 dark:text-sky-200">
              Pengaturan Jam Terpusat (otomatis masuk Jadwal & Pengingat Aplikasi)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={routineState.morningEnabled}
                    onChange={(e) =>
                      setRoutineState((prev) =>
                        updateDailyRoutineSettings(prev, { morningEnabled: e.target.checked })
                      )
                    }
                  />
                  Pagi
                </span>
                <input
                  type="time"
                  value={routineState.morningTime}
                  onChange={(e) =>
                    setRoutineState((prev) =>
                      updateDailyRoutineSettings(prev, { morningTime: e.target.value })
                    )
                  }
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={routineState.bibleEnabled}
                    onChange={(e) =>
                      setRoutineState((prev) =>
                        updateDailyRoutineSettings(prev, { bibleEnabled: e.target.checked })
                      )
                    }
                  />
                  Alkitab
                </span>
                <input
                  type="time"
                  value={routineState.bibleTime}
                  onChange={(e) =>
                    setRoutineState((prev) =>
                      updateDailyRoutineSettings(prev, { bibleTime: e.target.value })
                    )
                  }
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs dark:bg-slate-900">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={routineState.eveningEnabled}
                    onChange={(e) =>
                      setRoutineState((prev) =>
                        updateDailyRoutineSettings(prev, { eveningEnabled: e.target.checked })
                      )
                    }
                  />
                  Malam
                </span>
                <input
                  type="time"
                  value={routineState.eveningTime}
                  onChange={(e) =>
                    setRoutineState((prev) =>
                      updateDailyRoutineSettings(prev, { eveningTime: e.target.value })
                    )
                  }
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </div>
          </div>
        )}

        {/* Switch Todo Pagi / Todo Malam (2 baris agar lega di layar HP) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRoutineViewTab('morning')}
            className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
              routineViewTab === 'morning'
                ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Sunrise className="h-4 w-4 shrink-0" />
              <span>Todo Pagi ({morningDoneCount}/{MORNING_ROUTINE_STEPS.length})</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium opacity-80">
              <Clock className="h-3 w-3" />
              <span>Jadwal {routineState.morningTime}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setRoutineViewTab('evening')}
            className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
              routineViewTab === 'evening'
                ? 'border-indigo-400 bg-indigo-50 text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Sunset className="h-4 w-4 shrink-0" />
              <span>Todo Malam ({eveningDoneCount}/{EVENING_ROUTINE_STEPS.length})</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium opacity-80">
              <Clock className="h-3 w-3" />
              <span>Jadwal {routineState.eveningTime}</span>
            </span>
          </button>
        </div>

        {/* Daftar Langkah Todo Pagi / Malam */}
        <div className="space-y-2">
          {(routineViewTab === 'morning' ? MORNING_ROUTINE_STEPS : EVENING_ROUTINE_STEPS).map(
            (step) => {
              const checked = completedSteps.has(step.id);
              return (
                <div
                  key={step.id}
                  className={`flex flex-col gap-2 rounded-xl border p-3 ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                      : 'border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleRoutineStep(step.id)}
                    className="flex min-h-[40px] w-full items-start gap-2.5 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-bold leading-snug ${
                          checked
                            ? 'text-emerald-800 line-through dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {step.hint}
                      </p>
                    </div>
                  </button>

                  {step.targetModuleId && step.actionLabel && (
                    <div className="flex justify-end pl-7">
                      <button
                        type="button"
                        onClick={() => handleOpenRoutineTarget(step)}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white active:bg-sky-700 sm:w-auto"
                      >
                        <span>Buka {step.actionLabel}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            }
          )}

          {/* Baris Ringkas Baca Alkitab Harian */}
          {BIBLE_ROUTINE_STEPS.map((step) => {
            const checked = completedSteps.has(step.id);
            return (
              <div
                key={step.id}
                className={`flex flex-col gap-2 rounded-xl border p-3 ${
                  bibleDone
                    ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-amber-200/80 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/15'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleToggleRoutineStep(step.id)}
                  className="flex min-h-[40px] w-full items-start gap-2.5 text-left"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`flex flex-wrap items-center gap-1.5 text-xs font-bold leading-snug ${
                        checked
                          ? 'text-emerald-800 line-through dark:text-emerald-300'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{step.label}</span>
                      <span className="text-[11px] font-medium text-slate-500">
                        ({routineState.bibleTime})
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {step.hint}
                    </p>
                  </div>
                </button>
                <div className="flex justify-end pl-7">
                  <button
                    type="button"
                    onClick={() => handleOpenRoutineTarget(step)}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white active:bg-amber-700 sm:w-auto"
                  >
                    <span>Buka {step.actionLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
          </>
        )}
      </section>

      {/* Pelacak Waktu Buka Aplikasi (Timeline 12 Jam & Akumulasi Pagi/Malam) */}
      <AppUsageCard usageState={usageState} />

      {/* App Launcher Grid (2 Kolom Mobile-First) */}
      <section className="space-y-2.5" data-tutorial="hub-grid">
        <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
          Daftar Aplikasi ({modules.filter((m) => m.status === 'active').length})
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            const isActive = mod.status === 'active';
            const notifCount = notificationCounts[mod.id] ?? 0;
            return (
              <button
                key={mod.id}
                type="button"
                data-tutorial={`module-${mod.id}`}
                disabled={!isActive}
                onClick={() => isActive && onSelectModule(mod.id)}
                className={`flex min-h-[132px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all ${
                  isActive
                    ? 'border-slate-200 bg-white shadow-xs active:scale-[0.98] active:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:active:bg-slate-800'
                    : 'border-slate-200/60 bg-slate-100/70 opacity-65 dark:border-slate-800/60 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${mod.accentColor}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {notifCount > 0 && (
                      <span
                        className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs"
                        aria-label={`${notifCount} notifikasi`}
                      >
                        {notifCount}
                      </span>
                    )}
                    {mod.badge && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider ${
                          mod.badge === 'RECOMMENDED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        }`}
                      >
                        {mod.badge}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 w-full">
                  <h3 className="text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                    {mod.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pengaturan Global di Homepage */}
      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Pengaturan Aplikasi
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-700" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenBackup}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <HardDrive className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Export / Import</span>
          </button>
          <button
            type="button"
            onClick={onOpenInbox}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Bell className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <span>Inbox ({unreadInboxCount})</span>
          </button>
          <button
            type="button"
            onClick={onOpenSupport}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 text-xs font-semibold text-amber-900 active:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
          >
            <Coffee className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Video &amp; Donasi</span>
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 text-xs font-semibold text-indigo-900 active:bg-indigo-100 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200"
          >
            <MessageSquarePlus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              {authSession
                ? `Akun (${authSession.isAdmin ? 'Admin' : 'Akses Khusus'}) & Kotak Saran`
                : 'Kotak Saran & Akun Akses Khusus'}
            </span>
          </button>
          <InviteButton variant="tile" />
        </div>
        <div className="flex items-center justify-center gap-1.5 pt-1 text-[10px] text-slate-500">
          <PlaySquare className="h-3.5 w-3.5 text-rose-500" />
          <span>Video tutorial per versi &amp; panduan install PWA di HP tersedia di Video &amp; Donasi</span>
        </div>
      </section>
    </div>
  );
}
