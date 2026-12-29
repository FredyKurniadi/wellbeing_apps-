import { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Clock, FlipHorizontal } from 'lucide-react';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import {
  formatDurationShort,
  summarizeUsageForDate,
  type UsageSegment,
  type UsageTrackerState
} from './usageTrackerService';

interface AppUsageCardProps {
  usageState: UsageTrackerState;
}

function TimelineBar12h({
  label,
  ticks,
  segments,
  barColor
}: {
  label: string;
  ticks: string[];
  segments: UsageSegment[];
  barColor: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600 dark:text-slate-300">
        <span>{label}</span>
        <span>
          {segments.length > 0
            ? segments.map((s) => `${s.startLabel}–${s.endLabel}`).slice(0, 3).join(', ') +
              (segments.length > 3 ? ` (+${segments.length - 3})` : '')
            : 'Belum ada aktivitas'}
        </span>
      </div>
      <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        {segments.map((seg) => {
          const leftPct = (seg.startMinute / 720) * 100;
          const widthPct = Math.max(1.5, ((seg.endMinute - seg.startMinute) / 720) * 100);
          return (
            <div
              key={seg.id}
              title={`${seg.moduleTitle}: ${seg.startLabel}–${seg.endLabel}`}
              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
              className={`absolute top-0.5 bottom-0.5 rounded-full ${barColor}`}
            />
          );
        })}
      </div>
      <div className="flex justify-between text-[9px] text-slate-400">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}

export function AppUsageCard({ usageState }: AppUsageCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'timeline' | 'accumulated'>('timeline');
  const [selectedDate, setSelectedDate] = useState(() => getTodayIsoDate());

  const summary = summarizeUsageForDate(usageState, selectedDate);

  return (
    <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="min-w-0 flex-1 text-left"
        >
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            <Clock className="h-3.5 w-3.5 text-sky-600" />
            <span>Waktu Pakai &amp; Estimasi Jadwal</span>
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Hari ini: Pagi {formatDurationShort(summary.totalMorningSeconds)} · Malam{' '}
            {formatDurationShort(summary.totalEveningSeconds)}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span>{expanded ? 'Tutup' : 'Buka'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="space-y-3 pt-1">
          {/* Estimasi Kebutuhan Waktu Pagi & Malam */}
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 text-[11px] text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
            <p className="font-bold">Estimasi Kebutuhan Waktu Penjadwalan Diri:</p>
            <p className="mt-0.5">
              Berdasarkan rata-rata penggunaan Anda, sisihkan sekitar{' '}
              <strong>{summary.recommendedMorningMinutes} menit di pagi hari</strong> (renungan/doa)
              dan <strong>{summary.recommendedEveningMinutes} menit di malam hari</strong> (evaluasi).
            </p>
          </div>

          {/* Kontrol Tanggal & Switch Mode 1 (Timeline 12j) <-> Mode 2 (Akumulasi) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[34px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'timeline' ? 'accumulated' : 'timeline'))}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-[11px] font-bold text-white dark:bg-indigo-600"
            >
              {mode === 'timeline' ? (
                <>
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Flip: Mode Akumulasi</span>
                </>
              ) : (
                <>
                  <FlipHorizontal className="h-3.5 w-3.5" />
                  <span>Flip: Garis Jam 12j</span>
                </>
              )}
            </button>
          </div>

          {/* MODE 1: TIMELINE 12 JAM (PAGI & MALAM TERPISAH) */}
          {mode === 'timeline' ? (
            <div className="space-y-3">
              <div className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-950/40">
                <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                  Keseluruhan Semua Aplikasi (Garis Jam Buka–Tutup)
                </p>
                <TimelineBar12h
                  label="Pagi (00:00 – 12:00)"
                  ticks={['00:00', '03:00', '06:00', '09:00', '12:00']}
                  segments={summary.allMorningSegments}
                  barColor="bg-amber-500"
                />
                <TimelineBar12h
                  label="Malam (12:00 – 24:00)"
                  ticks={['12:00', '15:00', '18:00', '21:00', '24:00']}
                  segments={summary.allEveningSegments}
                  barColor="bg-indigo-500"
                />
              </div>

              {summary.byModule.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Per Aplikasi:
                  </p>
                  {summary.byModule.map((mod) => (
                    <div
                      key={mod.moduleId}
                      className="space-y-2 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-white">
                        <span>{mod.moduleTitle}</span>
                        <span className="text-[11px] text-slate-500">
                          {formatDurationShort(mod.totalSeconds)}
                        </span>
                      </div>
                      <TimelineBar12h
                        label="Pagi"
                        ticks={['00', '03', '06', '09', '12']}
                        segments={mod.morningSegments}
                        barColor="bg-amber-500"
                      />
                      <TimelineBar12h
                        label="Malam"
                        ticks={['12', '15', '18', '21', '24']}
                        segments={mod.eveningSegments}
                        barColor="bg-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* MODE 2: AKUMULASI LAMA PENGGUNAAN PER 12 JAM */
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-950/30">
                  <p className="text-[10px] text-amber-800 dark:text-amber-300">Pagi (&lt;12:00)</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {formatDurationShort(summary.totalMorningSeconds)}
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-2 dark:bg-indigo-950/30">
                  <p className="text-[10px] text-indigo-800 dark:text-indigo-300">
                    Malam (12–24)
                  </p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {formatDurationShort(summary.totalEveningSeconds)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
                  <p className="text-[10px] text-slate-600 dark:text-slate-300">Total Hari Ini</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {formatDurationShort(summary.totalDaySeconds)}
                  </p>
                </div>
              </div>

              {summary.byModule.length > 0 ? (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-[11px] dark:divide-slate-800 dark:border-slate-800">
                  <div className="grid grid-cols-4 bg-slate-50 px-2.5 py-1.5 font-bold text-slate-500 dark:bg-slate-800/70">
                    <span>Aplikasi</span>
                    <span className="text-right">Pagi</span>
                    <span className="text-right">Malam</span>
                    <span className="text-right">Total</span>
                  </div>
                  {summary.byModule.map((mod) => (
                    <div key={mod.moduleId} className="grid grid-cols-4 px-2.5 py-2">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {mod.moduleTitle}
                      </span>
                      <span className="text-right text-amber-700 dark:text-amber-300">
                        {formatDurationShort(mod.morningSeconds)}
                      </span>
                      <span className="text-right text-indigo-700 dark:text-indigo-300">
                        {formatDurationShort(mod.eveningSeconds)}
                      </span>
                      <span className="text-right font-bold text-slate-900 dark:text-white">
                        {formatDurationShort(mod.totalSeconds)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-[11px] text-slate-500">
                  Belum ada waktu penggunaan tercatat pada tanggal ini.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
