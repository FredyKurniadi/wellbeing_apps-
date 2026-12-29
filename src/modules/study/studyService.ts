import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  addTodoItem,
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import {
  parseImportedModuleJson,
  parseImportedRoadmapJson
} from './promptGenerator';
import type {
  InterestingMaterial,
  MaterialStatus,
  PomodoroSession,
  SavedCurriculumTrack,
  SavedStudyModule,
  StudyState,
  StudyTodoItem,
  StudyTodoStatus
} from './types';

export const STUDY_STORAGE_KEY = 'study_v1';

export const DEFAULT_STUDY_CATEGORIES: Category[] = [
  { id: 'scat_tech', name: 'Teknologi & Coding', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'scat_finance', name: 'Keuangan & Bisnis', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'scat_general', name: 'Pengetahuan Umum', createdAt: '2026-12-17T00:00:00.000Z' }
];

export function loadStudyState(
  storage: StorageAdapter = defaultStorage
): StudyState {
  const saved = storage.getItem<StudyState | null>(STUDY_STORAGE_KEY, null);
  if (
    !saved ||
    !Array.isArray(saved.categories) ||
    !Array.isArray(saved.sessions) ||
    !Array.isArray(saved.todos) ||
    !Array.isArray(saved.materials)
  ) {
    return {
      categories: [...DEFAULT_STUDY_CATEGORIES],
      sessions: [],
      todos: [],
      materials: []
    };
  }
  return {
    ...saved,
    tracks: Array.isArray(saved.tracks) ? saved.tracks : []
  };
}

export function saveStudyState(
  state: StudyState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(STUDY_STORAGE_KEY, state);
}

export function recordPomodoroSession(
  state: StudyState,
  params: { topic: string; focusMinutes: number; breakMinutes: number },
  now: Date = new Date()
): StudyState {
  const session: PomodoroSession = {
    id: generateId('pom'),
    topic: params.topic.trim() || 'Sesi Fokus Belajar',
    focusMinutes: params.focusMinutes,
    breakMinutes: params.breakMinutes,
    date: getTodayIsoDate(now),
    completedAt: now.toISOString()
  };

  return {
    ...state,
    sessions: [session, ...state.sessions]
  };
}

function resolveStudyCategory(
  categories: readonly Category[],
  categoryId?: string,
  newCategoryName?: string,
  now: Date = new Date()
): { ok: boolean; categories: Category[]; categoryId: string; error?: string } {
  let nextCategories = [...categories];
  let targetId = categoryId ?? '';

  if (newCategoryName !== undefined) {
    const res = addCategory(categories, newCategoryName, now);
    if (!res.ok && res.category) {
      targetId = res.category.id;
    } else if (!res.ok || !res.category) {
      return {
        ok: false,
        categories: nextCategories,
        categoryId: '',
        error: res.error ?? 'Gagal membuat kategori.'
      };
    } else {
      nextCategories = res.categories;
      targetId = res.category.id;
    }
  }

  if (!nextCategories.some((c) => c.id === targetId)) {
    return {
      ok: false,
      categories: nextCategories,
      categoryId: '',
      error: 'Silakan pilih kategori terlebih dahulu.'
    };
  }

  return { ok: true, categories: nextCategories, categoryId: targetId };
}

export function addStudyTodo(
  state: StudyState,
  input: {
    title: string;
    categoryId?: string;
    newCategoryName?: string;
    note?: string;
    linkedMaterialId?: string;
    linkedTrackId?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: StudyState; todo?: StudyTodoItem; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Judul todo belajar tidak boleh kosong.' };
  }

  const catRes = resolveStudyCategory(
    state.categories,
    input.categoryId,
    input.newCategoryName,
    now
  );
  if (!catRes.ok) return { ok: false, state, error: catRes.error };

  const isoNow = now.toISOString();
  const linkedMat = input.linkedMaterialId
    ? state.materials.find((m) => m.id === input.linkedMaterialId)
    : undefined;
  const resolvedTrackId = input.linkedTrackId || linkedMat?.linkedTrackId || undefined;
  const todo: StudyTodoItem = {
    id: generateId('stodo'),
    title,
    categoryId: catRes.categoryId,
    note: (input.note ?? '').trim(),
    linkedMaterialId: input.linkedMaterialId || undefined,
    linkedTrackId: resolvedTrackId,
    status: 'active',
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    todo,
    state: {
      ...state,
      categories: catRes.categories,
      todos: [todo, ...state.todos]
    }
  };
}

export function updateStudyTodo(
  state: StudyState,
  todoId: string,
  updates: {
    title?: string;
    categoryId?: string;
    note?: string;
    linkedMaterialId?: string;
    linkedTrackId?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: StudyState; error?: string } {
  const target = state.todos.find((t) => t.id === todoId);
  if (!target) return { ok: false, state, error: 'Todo tidak ditemukan.' };
  const nextTitle = updates.title !== undefined ? updates.title.trim() : target.title;
  if (!nextTitle) return { ok: false, state, error: 'Judul todo tidak boleh kosong.' };
  const nextCat = updates.categoryId ?? target.categoryId;
  if (!state.categories.some((c) => c.id === nextCat)) {
    return { ok: false, state, error: 'Kategori tidak ditemukan.' };
  }
  const nextMaterialId =
    updates.linkedMaterialId !== undefined
      ? updates.linkedMaterialId || undefined
      : target.linkedMaterialId;
  const linkedMat = nextMaterialId
    ? state.materials.find((m) => m.id === nextMaterialId)
    : undefined;
  const nextTrackId =
    updates.linkedTrackId !== undefined
      ? updates.linkedTrackId || undefined
      : updates.linkedMaterialId !== undefined
        ? linkedMat?.linkedTrackId || undefined
        : target.linkedTrackId;
  return {
    ok: true,
    state: {
      ...state,
      todos: state.todos.map((t) =>
        t.id === todoId
          ? {
              ...t,
              title: nextTitle,
              categoryId: nextCat,
              note: updates.note !== undefined ? updates.note.trim() : t.note,
              linkedMaterialId: nextMaterialId,
              linkedTrackId: nextTrackId,
              updatedAt: now.toISOString()
            }
          : t
      )
    }
  };
}

export function setStudyTodoStatus(
  state: StudyState,
  todoId: string,
  status: StudyTodoStatus,
  now: Date = new Date()
): StudyState {
  const isoNow = now.toISOString();
  return {
    ...state,
    todos: state.todos.map((t) =>
      t.id === todoId ? { ...t, status, updatedAt: isoNow } : t
    )
  };
}

export function deleteStudyTodo(state: StudyState, todoId: string): StudyState {
  return {
    ...state,
    todos: state.todos.filter((t) => t.id !== todoId)
  };
}

/**
 * Mengirim Study Todo ke modul Planner (sebagai Todo Umum atau Jadwal).
 */
export function sendStudyTodoToPlanner(
  studyState: StudyState,
  todoId: string,
  target:
    | { mode: 'todo' }
    | { mode: 'schedule'; date: string; startTime: string; endTime: string },
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; studyState: StudyState; error?: string } {
  const todo = studyState.todos.find((t) => t.id === todoId);
  if (!todo) {
    return { ok: false, studyState, error: 'Todo belajar tidak ditemukan.' };
  }

  const plannerState = loadPlannerState(storage);
  const categoryName =
    studyState.categories.find((c) => c.id === todo.categoryId)?.name ?? 'Belajar';

  if (target.mode === 'todo') {
    const res = addTodoItem(
      plannerState,
      {
        title: `[Belajar] ${todo.title}`,
        newCategoryName: categoryName,
        note: todo.note
      },
      now
    );
    if (!res.ok) return { ok: false, studyState, error: res.error };
    savePlannerState(res.state, storage);
  } else {
    const res = createScheduleItems(
      plannerState,
      {
        title: `[Belajar] ${todo.title}`,
        newCategoryName: categoryName,
        startDate: target.date,
        startTime: target.startTime,
        endTime: target.endTime,
        note: todo.note,
        recurrence: 'once'
      },
      now
    );
    if (!res.ok) return { ok: false, studyState, error: res.error };
    savePlannerState(res.state, storage);
  }

  const syncStatus = target.mode === 'todo' ? 'general_todo' : 'scheduled';
  const isoNow = now.toISOString();
  return {
    ok: true,
    studyState: {
      ...studyState,
      todos: studyState.todos.map((t) =>
        t.id === todoId
          ? { ...t, plannerSyncStatus: syncStatus, updatedAt: isoNow }
          : t
      )
    }
  };
}

export function addInterestingMaterial(
  state: StudyState,
  input: {
    title: string;
    categoryId?: string;
    newCategoryName?: string;
    url?: string;
    reason?: string;
    linkedTrackId?: string;
  },
  now: Date = new Date()
): {
  ok: boolean;
  state: StudyState;
  material?: InterestingMaterial;
  error?: string;
} {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Judul materi tidak boleh kosong.' };
  }

  const catRes = resolveStudyCategory(
    state.categories,
    input.categoryId,
    input.newCategoryName,
    now
  );
  if (!catRes.ok) return { ok: false, state, error: catRes.error };

  const material: InterestingMaterial = {
    id: generateId('mat'),
    title,
    categoryId: catRes.categoryId,
    url: (input.url ?? '').trim(),
    reason: (input.reason ?? '').trim(),
    linkedTrackId: input.linkedTrackId || undefined,
    status: 'wishlist',
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    material,
    state: {
      ...state,
      categories: catRes.categories,
      materials: [material, ...state.materials]
    }
  };
}

export function updateInterestingMaterial(
  state: StudyState,
  materialId: string,
  updates: {
    title?: string;
    categoryId?: string;
    url?: string;
    reason?: string;
    linkedTrackId?: string;
  }
): { ok: boolean; state: StudyState; error?: string } {
  const target = state.materials.find((m) => m.id === materialId);
  if (!target) return { ok: false, state, error: 'Materi tidak ditemukan.' };
  const nextTitle = updates.title !== undefined ? updates.title.trim() : target.title;
  if (!nextTitle) return { ok: false, state, error: 'Judul materi tidak boleh kosong.' };
  const nextCat = updates.categoryId ?? target.categoryId;
  if (!state.categories.some((c) => c.id === nextCat)) {
    return { ok: false, state, error: 'Kategori tidak ditemukan.' };
  }
  return {
    ok: true,
    state: {
      ...state,
      materials: state.materials.map((m) =>
        m.id === materialId
          ? {
              ...m,
              title: nextTitle,
              categoryId: nextCat,
              url: updates.url !== undefined ? updates.url.trim() : m.url,
              reason: updates.reason !== undefined ? updates.reason.trim() : m.reason,
              linkedTrackId:
                updates.linkedTrackId !== undefined
                  ? updates.linkedTrackId || undefined
                  : m.linkedTrackId
            }
          : m
      )
    }
  };
}

/**
 * Memasukkan item List Materi Menarik menjadi Todo Belajar (dengan kategori & modul terhubung).
 */
export function promoteMaterialToStudyTodo(
  state: StudyState,
  materialId: string,
  now: Date = new Date()
): { ok: boolean; state: StudyState; todo?: StudyTodoItem; error?: string } {
  const mat = state.materials.find((m) => m.id === materialId);
  if (!mat) return { ok: false, state, error: 'Materi menarik tidak ditemukan.' };
  const noteParts = [mat.reason, mat.url].filter(Boolean);
  return addStudyTodo(
    state,
    {
      title: mat.title,
      categoryId: mat.categoryId,
      note: noteParts.join(' — '),
      linkedMaterialId: mat.id,
      linkedTrackId: mat.linkedTrackId
    },
    now
  );
}

/**
 * Resolve linked module track for a todo automatically via:
 * 1) todo.linkedMaterialId -> material.linkedTrackId / track.linkedMaterialId, or
 * 2) direct todo.linkedTrackId fallback.
 */
export function resolveTrackForTodo(
  todo: StudyTodoItem,
  state: StudyState
): SavedCurriculumTrack | undefined {
  const tracks = state.tracks ?? [];
  if (todo.linkedMaterialId) {
    const mat = state.materials.find((m) => m.id === todo.linkedMaterialId);
    if (mat?.linkedTrackId) {
      const matTrack = tracks.find((t) => t.id === mat.linkedTrackId);
      if (matTrack) return matTrack;
    }
    const reverseTrack = tracks.find((t) => t.linkedMaterialId === todo.linkedMaterialId);
    if (reverseTrack) return reverseTrack;
  }
  if (todo.linkedTrackId) {
    return tracks.find((t) => t.id === todo.linkedTrackId);
  }
  return undefined;
}

export function setMaterialStatus(
  state: StudyState,
  materialId: string,
  status: MaterialStatus
): StudyState {
  return {
    ...state,
    materials: state.materials.map((m) =>
      m.id === materialId ? { ...m, status } : m
    )
  };
}

export function deleteInterestingMaterial(
  state: StudyState,
  materialId: string
): StudyState {
  return {
    ...state,
    materials: state.materials.filter((m) => m.id !== materialId)
  };
}

export function deleteStudyCategory(
  state: StudyState,
  categoryId: string
): { ok: boolean; state: StudyState; error?: string } {
  const usedCount =
    state.todos.filter((t) => t.categoryId === categoryId).length +
    state.materials.filter((m) => m.categoryId === categoryId).length +
    (state.tracks ?? []).filter((tr) => tr.categoryId === categoryId).length;

  const res = deleteCategoryIfEmpty(state.categories, categoryId, usedCount);
  if (!res.ok) return { ok: false, state, error: res.error };

  return {
    ok: true,
    state: { ...state, categories: res.categories }
  };
}

export interface TrackBindingMeta {
  categoryId?: string;
  linkedTodoId?: string;
  linkedMaterialId?: string;
}

export function updateTrackBindings(
  state: StudyState,
  trackId: string,
  meta: TrackBindingMeta,
  now: Date = new Date()
): StudyState {
  const isoNow = now.toISOString();
  const nextTracks = (state.tracks ?? []).map((t) =>
    t.id === trackId
      ? {
          ...t,
          categoryId: meta.categoryId !== undefined ? meta.categoryId || undefined : t.categoryId,
          linkedTodoId:
            meta.linkedTodoId !== undefined ? meta.linkedTodoId || undefined : t.linkedTodoId,
          linkedMaterialId:
            meta.linkedMaterialId !== undefined
              ? meta.linkedMaterialId || undefined
              : t.linkedMaterialId,
          updatedAt: isoNow
        }
      : t
  );

  // Sinkronkan linkedTrackId di Todo/Materi target bila dihubungkan
  const nextTodos = state.todos.map((td) => {
    if (meta.linkedTodoId && td.id === meta.linkedTodoId) {
      return { ...td, linkedTrackId: trackId, updatedAt: isoNow };
    }
    if (meta.linkedMaterialId && td.linkedMaterialId === meta.linkedMaterialId) {
      return { ...td, linkedTrackId: trackId, updatedAt: isoNow };
    }
    return td;
  });
  const nextMaterials = meta.linkedMaterialId
    ? state.materials.map((mt) =>
        mt.id === meta.linkedMaterialId ? { ...mt, linkedTrackId: trackId } : mt
      )
    : state.materials;

  return {
    ...state,
    tracks: nextTracks,
    todos: nextTodos,
    materials: nextMaterials
  };
}

/**
 * Mengimpor Daftar Modul Kurikulum (===WELLBEING_ROADMAP_START===) dari AI
 * sehingga web bisa langsung menghasilkan prompt modul 1, 2, ..., N secara berurutan.
 */
export function importAndSaveCurriculumRoadmap(
  state: StudyState,
  rawText: string,
  now: Date = new Date(),
  meta?: TrackBindingMeta
): {
  ok: boolean;
  state: StudyState;
  track?: SavedCurriculumTrack;
  error?: string;
} {
  const parsed = parseImportedRoadmapJson(rawText);
  if (!parsed.ok || !parsed.roadmap || !parsed.curriculumTitle) {
    return { ok: false, state, error: parsed.error ?? 'Gagal mengimpor daftar modul.' };
  }

  const tracks = state.tracks ?? [];
  const isoNow = now.toISOString();
  const newTrack: SavedCurriculumTrack = {
    id: generateId('trk'),
    title: parsed.curriculumTitle,
    depthLevel: parsed.depthLevel ?? 'Umum',
    categoryId: meta?.categoryId || undefined,
    linkedTodoId: meta?.linkedTodoId || undefined,
    linkedMaterialId: meta?.linkedMaterialId || undefined,
    roadmap: parsed.roadmap,
    modules: [],
    createdAt: isoNow,
    updatedAt: isoNow
  };

  let nextState: StudyState = {
    ...state,
    tracks: [newTrack, ...tracks]
  };
  if (meta?.linkedTodoId || meta?.linkedMaterialId) {
    nextState = updateTrackBindings(nextState, newTrack.id, meta, now);
  }

  return {
    ok: true,
    track: newTrack,
    state: nextState
  };
}

/**
 * Auto-detect: jika teks berisi WELLBEING_ROADMAP_START -> simpan sebagai kurikulum baru;
 * jika berisi WELLBEING_MODULE_START -> simpan isi modul ke kurikulum.
 */
export function importStudyAiOutput(
  state: StudyState,
  rawText: string,
  now: Date = new Date(),
  meta?: TrackBindingMeta & { targetTrackId?: string }
): {
  ok: boolean;
  kind?: 'roadmap' | 'module';
  state: StudyState;
  track?: SavedCurriculumTrack;
  sessionNumber?: number;
  error?: string;
} {
  if (
    /===WELLBEING_ROADMAP_START===/i.test(rawText) ||
    (/"modules"\s*:/.test(rawText) && !/"bagian_materi"\s*:/.test(rawText))
  ) {
    const res = importAndSaveCurriculumRoadmap(state, rawText, now, meta);
    return { ...res, kind: 'roadmap' };
  }
  const modRes = importAndSaveStudyModule(state, rawText, now, meta?.targetTrackId);
  return { ...modRes, kind: 'module' };
}

/**
 * Mengimpor output JSON modul dari AI dan menyimpannya ke Perpustakaan Kurikulum lokal.
 * Jika kurikulum dengan judul yang sama sudah ada, sesi baru ditambahkan/diperbarui di dalamnya.
 */
export function importAndSaveStudyModule(
  state: StudyState,
  rawText: string,
  now: Date = new Date(),
  targetTrackId?: string
): {
  ok: boolean;
  state: StudyState;
  track?: SavedCurriculumTrack;
  sessionNumber?: number;
  error?: string;
} {
  const parsed = parseImportedModuleJson(rawText, now);
  if (!parsed.ok || !parsed.module || !parsed.curriculumTitle) {
    return { ok: false, state, error: parsed.error ?? 'Gagal mengimpor modul.' };
  }

  const tracks = state.tracks ?? [];
  const isoNow = now.toISOString();
  const existingIdx = targetTrackId
    ? tracks.findIndex((t) => t.id === targetTrackId)
    : tracks.findIndex(
        (t) => t.title.toLowerCase() === parsed.curriculumTitle!.toLowerCase()
      );

  let updatedTrack: SavedCurriculumTrack;
  let nextTracks: SavedCurriculumTrack[];

  if (existingIdx >= 0) {
    const existing = tracks[existingIdx];
    const filteredModules = existing.modules.filter(
      (m) => m.sessionNumber !== parsed.module!.sessionNumber
    );
    const mergedModules = [...filteredModules, parsed.module].sort(
      (a, b) => a.sessionNumber - b.sessionNumber
    );
    updatedTrack = {
      ...existing,
      roadmap:
        parsed.roadmap && parsed.roadmap.length > 0
          ? parsed.roadmap
          : existing.roadmap,
      modules: mergedModules,
      updatedAt: isoNow
    };
    nextTracks = tracks.map((t, idx) => (idx === existingIdx ? updatedTrack : t));
  } else {
    updatedTrack = {
      id: generateId('trk'),
      title: parsed.curriculumTitle,
      depthLevel: parsed.depthLevel ?? 'Umum',
      roadmap:
        parsed.roadmap && parsed.roadmap.length > 0
          ? parsed.roadmap
          : [
              {
                sesiKe: parsed.module.sessionNumber,
                judul: parsed.module.title,
                ringkasan: ''
              }
            ],
      modules: [parsed.module],
      createdAt: isoNow,
      updatedAt: isoNow
    };
    nextTracks = [updatedTrack, ...tracks];
  }

  return {
    ok: true,
    track: updatedTrack,
    sessionNumber: parsed.module.sessionNumber,
    state: {
      ...state,
      tracks: nextTracks
    }
  };
}

export function toggleModuleSessionCompleted(
  state: StudyState,
  trackId: string,
  sessionNumber: number
): StudyState {
  const tracks = state.tracks ?? [];
  return {
    ...state,
    tracks: tracks.map((t) =>
      t.id === trackId
        ? {
            ...t,
            modules: t.modules.map((m) =>
              m.sessionNumber === sessionNumber
                ? { ...m, completed: !m.completed }
                : m
            )
          }
        : t
    )
  };
}

export function replaceModuleSessionVersion(
  state: StudyState,
  trackId: string,
  candidate: SavedStudyModule,
  now: Date = new Date()
): StudyState {
  const tracks = state.tracks ?? [];
  const isoNow = now.toISOString();
  return {
    ...state,
    tracks: tracks.map((t) => {
      if (t.id !== trackId) return t;
      const existing = t.modules.find((m) => m.sessionNumber === candidate.sessionNumber);
      const nextModule: SavedStudyModule = {
        ...candidate,
        completed: existing?.completed ?? candidate.completed,
        importedAt: isoNow
      };
      const nextModules = [
        ...t.modules.filter((m) => m.sessionNumber !== candidate.sessionNumber),
        nextModule
      ].sort((a, b) => a.sessionNumber - b.sessionNumber);
      return {
        ...t,
        modules: nextModules,
        updatedAt: isoNow
      };
    })
  };
}

export function deleteStudyTrack(state: StudyState, trackId: string): StudyState {
  return {
    ...state,
    tracks: (state.tracks ?? []).filter((t) => t.id !== trackId)
  };
}
