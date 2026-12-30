import { APP_CHANGELOG, APP_VERSION } from '@core/changelog';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const INBOX_STORAGE_KEY = 'wellbeing_inbox_v1';
export const INBOX_RESET_EPOCH = '1.10.30';

export type InboxMessageType = 'app_update' | 'content_update' | 'announcement';

export interface InboxMessage {
  id: string;
  version?: string;
  date: string;
  title: string;
  summary: string;
  type: InboxMessageType;
  read: boolean;
}

export interface InboxState {
  lastSeenVersion: string;
  inboxEpoch?: string;
  messages: InboxMessage[];
}

export interface RemoteReleaseFeed {
  latestVersion?: string;
  releases?: Array<{
    id?: string;
    version?: string;
    date?: string;
    title?: string;
    summary?: string;
    type?: InboxMessageType;
  }>;
}

function buildLocalUpdateMessage(version: string): InboxMessage {
  const entry = APP_CHANGELOG.find((c) => c.version === version) ?? APP_CHANGELOG[0];
  return {
    id: `local_v_${version}`,
    version,
    date: entry?.date ?? new Date().toISOString().slice(0, 10),
    title: `Update Tersedia / Terpasang: v${version}`,
    summary:
      entry?.changes.slice(0, 2).join(' ') ??
      'Aplikasi telah diperbarui ke versi terbaru.',
    type: 'app_update',
    read: false
  };
}

export function loadInboxState(
  storage: StorageAdapter = defaultStorage,
  currentVersion: string = APP_VERSION
): InboxState {
  const saved = storage.getItem<InboxState | null>(INBOX_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.messages) || saved.inboxEpoch !== INBOX_RESET_EPOCH) {
    return {
      lastSeenVersion: currentVersion,
      inboxEpoch: INBOX_RESET_EPOCH,
      messages: [buildLocalUpdateMessage(currentVersion)]
    };
  }

  let messages = saved.messages;
  if (saved.lastSeenVersion !== currentVersion) {
    const msgId = `local_v_${currentVersion}`;
    if (!messages.some((m) => m.id === msgId)) {
      messages = [buildLocalUpdateMessage(currentVersion), ...messages];
    }
  }

  return {
    lastSeenVersion: currentVersion,
    inboxEpoch: INBOX_RESET_EPOCH,
    messages
  };
}

export function saveInboxState(
  state: InboxState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(INBOX_STORAGE_KEY, state);
}

export function mergeRemoteReleases(
  state: InboxState,
  feed: RemoteReleaseFeed
): { state: InboxState; addedCount: number } {
  const incoming = Array.isArray(feed.releases) ? feed.releases : [];
  const existingIds = new Set(state.messages.map((m) => m.id));
  const added: InboxMessage[] = [];

  for (const r of incoming) {
    const id = r.id?.trim() || (r.version ? `remote_v_${r.version}` : '');
    if (!id || existingIds.has(id) || !r.title) continue;
    existingIds.add(id);
    added.push({
      id,
      version: r.version,
      date: r.date ?? new Date().toISOString().slice(0, 10),
      title: r.title,
      summary: r.summary ?? '',
      type: r.type ?? 'app_update',
      read: false
    });
  }

  if (added.length === 0) {
    return { state, addedCount: 0 };
  }

  return {
    addedCount: added.length,
    state: {
      ...state,
      messages: [...added, ...state.messages]
    }
  };
}

export function markInboxMessageRead(state: InboxState, id: string): InboxState {
  return {
    ...state,
    messages: state.messages.map((m) => (m.id === id ? { ...m, read: true } : m))
  };
}

export function markAllInboxRead(state: InboxState): InboxState {
  return {
    ...state,
    messages: state.messages.map((m) => ({ ...m, read: true }))
  };
}

export function countUnreadInbox(state: InboxState): number {
  return state.messages.filter((m) => !m.read).length;
}

export async function fetchRemoteReleaseFeed(): Promise<RemoteReleaseFeed | null> {
  const customUrl = import.meta.env.VITE_RELEASES_FEED_URL as string | undefined;
  const url = customUrl?.trim() || '/releases.json';
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteReleaseFeed;
    return data;
  } catch {
    return null;
  }
}
