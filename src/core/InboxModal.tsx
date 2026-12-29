import { Bell, CheckCheck, RefreshCw, Sparkles } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import type { InboxState } from '@core/inboxService';

interface InboxModalProps {
  open: boolean;
  onClose: () => void;
  inbox: InboxState;
  checking: boolean;
  onCheckUpdates: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function InboxModal({
  open,
  onClose,
  inbox,
  checking,
  onCheckUpdates,
  onMarkRead,
  onMarkAllRead
}: InboxModalProps) {
  const unread = inbox.messages.filter((m) => !m.read).length;

  return (
    <BottomSheet open={open} onClose={onClose} title="Inbox & Notifikasi Update">
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={checking}
            onClick={onCheckUpdates}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-[11px] font-bold text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Memeriksa...' : 'Cek Update'}</span>
          </button>

          {unread > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Tandai Semua Dibaca</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {inbox.messages.map((msg) => (
            <button
              key={msg.id}
              type="button"
              onClick={() => onMarkRead(msg.id)}
              className={`w-full rounded-2xl border p-3 text-left transition-colors ${
                msg.read
                  ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                  {msg.type === 'content_update' ? (
                    <Sparkles className="h-3 w-3" />
                  ) : (
                    <Bell className="h-3 w-3" />
                  )}
                  <span>
                    {msg.type === 'content_update'
                      ? 'Update Konten'
                      : msg.type === 'app_update'
                        ? 'Update Aplikasi'
                        : 'Pengumuman'}
                    {msg.version ? ` · v${msg.version}` : ''}
                  </span>
                </span>
                <span className="text-[10px] text-slate-500">{msg.date}</span>
              </div>
              <p className="mt-1 font-extrabold text-slate-900 dark:text-white">
                {msg.title}
              </p>
              <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-300">
                {msg.summary}
              </p>
            </button>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
