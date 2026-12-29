import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import { loadPlannerState } from '@modules/planner/plannerService';
import {
  buildDiagnosticQuestionsPrompt,
  buildNextSessionPrompt,
  buildPersonalizedStudyPrompt,
  parseImportedModuleJson,
  parseImportedQuestionsJson,
  parseImportedRoadmapJson
} from './promptGenerator';
import {
  addInterestingMaterial,
  addStudyTodo,
  DEFAULT_STUDY_CATEGORIES,
  deleteStudyCategory,
  importAndSaveStudyModule,
  importStudyAiOutput,
  promoteMaterialToStudyTodo,
  recordPomodoroSession,
  replaceModuleSessionVersion,
  resolveTrackForTodo,
  sendStudyTodoToPlanner,
  toggleModuleSessionCompleted,
  updateInterestingMaterial,
  updateStudyTodo,
  updateTrackBindings
} from './studyService';
import type { StudyState } from './types';

describe('promptGenerator (general 2-stage flow)', () => {
  it('Tahap 1 menghasilkan prompt diagnostik general dengan kedalaman & custom fields dalam JSON', () => {
    const res = buildDiagnosticQuestionsPrompt({
      topic: 'Teori Musik: Harmoni & Progresi Akor',
      depthLevel: 'Kuliah S1',
      specificField: 'Komposisi Musik Pop/Jazz',
      customFields: [
        {
          id: 'c1',
          question: 'Alat musik yang saya pegang saat ini?',
          answer: 'Gitar akustik'
        }
      ]
    });

    expect(res.ok).toBe(true);
    expect(res.prompt).toContain('```json');
    expect(res.prompt).toContain('Kuliah S1 (Komposisi Musik Pop/Jazz)');
    expect(res.prompt).toContain('Gitar akustik');
    expect(res.prompt).toContain('"format": "wellbeing_form_v1"');
  });

  it('mengurai format JSON form (toleran terhadap == atau === atau JSON langsung) dan membuat semua field opsional', () => {
    const rawFromAi = `==WELLBEING_FORM_START==
\`\`\`json
{
  "gambaran_awal": {
    "definisi_sederhana": "Harmoni adalah gabungan nada yang terdengar selaras.",
    "meluas_peta_dan_prasyarat": "Bagian dari Teori Musik; prasyaratnya mengenal tangga nada.",
    "mendalam_inti": "Mempelajari progresi akor dan fungsi tonal."
  },
  "fields": [
    { "id": "q1", "pertanyaan": "Sudah bisa baca not balok?", "tipe": "select", "opsi": ["Belum", "Sedikit", "Lancar"], "wajib": true },
    { "id": "q2", "pertanyaan": "Fokus yang ingin dilatih?", "tipe": "multiselect", "opsi": ["Akord", "Ritme", "Improvisasi"] },
    { "id": "q3", "pertanyaan": "Ceritakan kendala Anda", "tipe": "textarea", "placeholder": "Tulis kendala..." }
  ]
}
\`\`\`
===WELLBEING_FORM_END===`;

    const parsed = parseImportedQuestionsJson(rawFromAi);
    expect(parsed.ok).toBe(true);
    expect(parsed.overview?.definisiSederhana).toContain('Harmoni');
    expect(parsed.questions).toHaveLength(3);
    expect(parsed.questions[0].type).toBe('select');
    expect(parsed.questions[0].options).toEqual(['Belum', 'Sedikit', 'Lancar']);
    expect(parsed.questions[0].required).toBe(false);
    expect(parsed.questions[1].type).toBe('multiselect');
    expect(parsed.questions[2].type).toBe('textarea');
  });

  it('Tahap 2 menggabungkan konteks, jawaban diagnostik, dan custom fields menjadi Pre + JSON + Post prompt', () => {
    const res = buildPersonalizedStudyPrompt({
      topic: 'Fotosintesis & Siklus Calvin',
      depthLevel: 'Setara SMA',
      pomodoroMinutes: 25,
      focusAreas: ['Analogi Awam', 'Diagram Alur'],
      diagnosticAnswers: [
        {
          id: 'q1',
          question: 'Sudah paham struktur kloroplas?',
          type: 'text',
          options: [],
          required: false,
          placeholder: 'Sudah/Belum',
          answer: 'Baru tahu namanya saja'
        }
      ],
      customFields: [
        { id: 'c1', question: 'Target ujian?', answer: 'UTBK Biologi' }
      ]
    });

    expect(res.ok).toBe(true);
    const jsonMatch = res.prompt.match(/```json\n([\s\S]*?)\n```/);
    expect(jsonMatch).not.toBeNull();
    const parsed = JSON.parse(jsonMatch![1]) as {
      tahap: string;
      jawaban_diagnostik: Array<{ id: string; jawaban: string }>;
      pertanyaan_tambahan_pengguna: Array<{ pertanyaan: string; jawaban: string }>;
    };
    expect(parsed.tahap).toBe('2_pembuatan_peta_dan_modul_belajar');
    expect(parsed.jawaban_diagnostik[0].jawaban).toBe('Baru tahu namanya saja');
    expect(parsed.pertanyaan_tambahan_pengguna[0].jawaban).toBe('UTBK Biologi');
    expect(res.prompt).toContain('"format": "wellbeing_roadmap_v1"');
  });

  it('mengimpor daftar 15 modul (===WELLBEING_ROADMAP_START===) dan men-generate prompt modul 1 -> modul 2', () => {
    const emptyState: StudyState = {
      categories: [...DEFAULT_STUDY_CATEGORIES],
      sessions: [],
      todos: [],
      materials: [],
      tracks: []
    };

    const modulesList = Array.from({ length: 15 }, (_, i) => ({
      sesi_ke: i + 1,
      judul: `Modul ${i + 1}`,
      ringkasan: `Materi 25 menit ke-${i + 1}`,
      prasyarat: i === 0 ? [] : [`Modul ${i}`]
    }));

    const roadmapRaw = `===WELLBEING_ROADMAP_START===
\`\`\`json
{
  "judul_kurikulum": "Kurikulum 15 Modul",
  "target_kedalaman": "Kuliah S1",
  "modules": ${JSON.stringify(modulesList)}
}
\`\`\`
===WELLBEING_ROADMAP_END===`;

    const parsedMap = parseImportedRoadmapJson(roadmapRaw);
    expect(parsedMap.ok).toBe(true);
    expect(parsedMap.roadmap).toHaveLength(15);

    const savedMap = importStudyAiOutput(emptyState, roadmapRaw);
    expect(savedMap.ok).toBe(true);
    expect(savedMap.kind).toBe('roadmap');
    expect(savedMap.track?.roadmap).toHaveLength(15);
    expect(savedMap.track?.modules).toHaveLength(0);

    const prompt1 = buildNextSessionPrompt({
      track: savedMap.track!,
      targetSessionNumber: 1
    });
    expect(prompt1).toContain('Modul 1');
    expect(prompt1).toContain('"format": "wellbeing_module_v1"');
  });

  it('mengimpor Hybrid JSON+Markdown modul, menyimpan ke perpustakaan, membuat prompt Sesi 2, dan menambah Sesi 2', () => {
    const emptyState: StudyState = {
      categories: [...DEFAULT_STUDY_CATEGORIES],
      sessions: [],
      todos: [],
      materials: [],
      tracks: []
    };

    const sesi1Raw = `===WELLBEING_MODULE_START===
\`\`\`json
{
  "judul_kurikulum": "Dasar Biologi Sel",
  "target_kedalaman": "Setara SMA",
  "roadmap": [
    { "sesi_ke": 1, "judul": "Struktur Sel", "ringkasan": "Membran & organel" },
    { "sesi_ke": 2, "judul": "Transportasi Membran", "ringkasan": "Difusi & osmosis" }
  ],
  "sesi": {
    "nomor": 1,
    "judul": "Struktur Sel",
    "durasi_menit": 25,
    "prasyarat": ["IPA dasar"]
  },
  "bagian_materi": [
    { "judul": "1. Tujuan Belajar", "isi_markdown": "- Mengenal organel inti" }
  ],
  "referensi_pencarian": ["Khan Academy Cell Structure"],
  "kuis": [
    { "id": "k1", "pertanyaan": "Apa fungsi mitokondria?", "jawaban": "Menghasilkan energi ATP." }
  ]
}
\`\`\`
===WELLBEING_MODULE_END===`;

    const parsed = parseImportedModuleJson(sesi1Raw);
    expect(parsed.ok).toBe(true);
    expect(parsed.module?.sections).toHaveLength(1);

    const saved1 = importAndSaveStudyModule(emptyState, sesi1Raw);
    expect(saved1.ok).toBe(true);
    expect(saved1.state.tracks).toHaveLength(1);

    const nextPrompt = buildNextSessionPrompt({
      track: saved1.track!,
      targetSessionNumber: 2
    });
    expect(nextPrompt).toContain('Transportasi Membran');
    expect(nextPrompt).toContain('"format": "wellbeing_module_v1"');

    const toggled = toggleModuleSessionCompleted(saved1.state, saved1.track!.id, 1);
    expect(toggled.tracks?.[0].modules[0].completed).toBe(true);
  });
});

describe('studyService', () => {
  const now = new Date(2026, 11, 17, 15, 0, 0);
  const emptyState: StudyState = {
    categories: [...DEFAULT_STUDY_CATEGORIES],
    sessions: [],
    todos: [],
    materials: []
  };

  it('mencatat sesi pomodoro selesai dengan tanggal otomatis hari ini', () => {
    const next = recordPomodoroSession(
      emptyState,
      { topic: 'Belajar TypeScript', focusMinutes: 25, breakMinutes: 5 },
      now
    );
    expect(next.sessions).toHaveLength(1);
    expect(next.sessions[0].date).toBe('2026-12-17');
  });

  it('mengirim todo belajar ke modul Planner (Jadwal / Todo) dan memproteksi hapus kategori', () => {
    const storage = new MemoryStorageAdapter();
    const added = addStudyTodo(
      emptyState,
      { title: 'Latihan 5 soal integral', categoryId: 'scat_general' },
      now
    );
    expect(added.ok).toBe(true);

    const blockedCat = deleteStudyCategory(added.state, 'scat_general');
    expect(blockedCat.ok).toBe(false);
    expect(blockedCat.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    const sent = sendStudyTodoToPlanner(
      added.state,
      added.todo!.id,
      { mode: 'schedule', date: '2026-12-18', startTime: '19:00', endTime: '19:25' },
      storage,
      now
    );
    expect(sent.ok).toBe(true);
    expect(sent.studyState.todos).toHaveLength(1);
    expect(sent.studyState.todos[0].plannerSyncStatus).toBe('scheduled');

    const sentGeneral = sendStudyTodoToPlanner(
      sent.studyState,
      added.todo!.id,
      { mode: 'todo' },
      storage,
      now
    );
    expect(sentGeneral.ok).toBe(true);
    expect(sentGeneral.studyState.todos[0].plannerSyncStatus).toBe('general_todo');

    const planner = loadPlannerState(storage);
    expect(planner.schedules).toHaveLength(1);
    expect(planner.schedules[0].title).toBe('[Belajar] Latihan 5 soal integral');
    expect(planner.todos).toHaveLength(1);
    expect(planner.todos[0].title).toBe('[Belajar] Latihan 5 soal integral');
  });

  it('menambah list materi menarik', () => {
    const res = addInterestingMaterial(
      emptyState,
      {
        title: 'Crash Course World History',
        categoryId: 'scat_general',
        url: 'https://youtube.com/playlist?list=example',
        reason: 'Ingin paham sejarah dunia secara ringkas'
      },
      now
    );
    expect(res.ok).toBe(true);
    expect(res.state.materials).toHaveLength(1);
  });

  it('mengedit materi menarik & todo, mengubah materi menjadi todo, dan mengikat modul ke kategori + judul', () => {
    // 1. Tambah & edit materi menarik
    let state = addInterestingMaterial(
      emptyState,
      { title: 'Aljabar Linear MIT', categoryId: 'scat_general', reason: 'Dasar ML' },
      now
    ).state;
    const matId = state.materials[0].id;
    const editedMat = updateInterestingMaterial(state, matId, {
      title: 'Aljabar Linear 18.06 MIT',
      reason: 'Fondasi matriks & eigen'
    });
    expect(editedMat.ok).toBe(true);
    state = editedMat.state;
    expect(state.materials[0].title).toBe('Aljabar Linear 18.06 MIT');

    // 2. Masukkan materi menarik ke Todo Belajar, lalu edit Todo tersebut
    const promoted = promoteMaterialToStudyTodo(state, matId, now);
    expect(promoted.ok).toBe(true);
    state = promoted.state;
    expect(state.todos).toHaveLength(1);
    expect(state.todos[0].linkedMaterialId).toBe(matId);
    const todoId = state.todos[0].id;

    const editedTodo = updateStudyTodo(
      state,
      todoId,
      { title: 'Tonton Kuliah Aljabar Linear Bab 1', note: 'Catat sifat determinan' },
      now
    );
    expect(editedTodo.ok).toBe(true);
    state = editedTodo.state;
    expect(state.todos[0].title).toBe('Tonton Kuliah Aljabar Linear Bab 1');

    // 3. Import roadmap dengan ikatan kategori & materi menarik -> Todo yang terikat materi otomatis terhubung ke modul
    const roadmapText = `===WELLBEING_ROADMAP_START===
{
  "format": "wellbeing_roadmap_v1",
  "kurikulum": "Aljabar Linear Dasar",
  "kedalaman": "Kuliah S1",
  "modules": [
    { "sesi_ke": 1, "judul": "Vektor & Ruang Vektor", "ringkasan": "Konsep dasar" }
  ]
}
===WELLBEING_ROADMAP_END===`;
    const imported = importStudyAiOutput(state, roadmapText, now, {
      categoryId: 'scat_general',
      linkedMaterialId: matId
    });
    expect(imported.ok).toBe(true);
    state = imported.state;
    expect(state.tracks?.[0].categoryId).toBe('scat_general');
    expect(state.tracks?.[0].linkedMaterialId).toBe(matId);
    expect(state.materials[0].linkedTrackId).toBe(state.tracks?.[0].id);
    expect(resolveTrackForTodo(state.todos[0], state)?.id).toBe(state.tracks?.[0].id);

    // Tambah Todo baru yang langsung disambungkan ke materi -> otomatis resolve modulnya
    const linkedTodoRes = addStudyTodo(
      state,
      {
        title: 'Latihan Soal Matriks',
        categoryId: 'scat_general',
        linkedMaterialId: matId
      },
      now
    );
    expect(linkedTodoRes.ok).toBe(true);
    state = linkedTodoRes.state;
    expect(resolveTrackForTodo(linkedTodoRes.todo!, state)?.id).toBe(state.tracks?.[0].id);

    // Update binding materi ke modul tetap menyinkronkan todo
    state = updateTrackBindings(state, state.tracks![0].id, {
      linkedMaterialId: matId
    }, now);
    expect(state.materials[0].linkedTrackId).toBe(state.tracks![0].id);
    expect(state.todos.every((td) => td.linkedTrackId === state.tracks![0].id)).toBe(true);

    // Kategori yang masih dipakai modul tidak boleh dihapus
    const blocked = deleteStudyCategory(state, 'scat_general');
    expect(blocked.ok).toBe(false);
  });

  it('parses module JSON containing nested python code blocks and unescaped LaTeX', () => {
    const geminiOutput = `\`\`\`json
{
  "format": "wellbeing_module_v1",
  "judul_kurikulum": "Kalkulus & Python",
  "target_kedalaman": "Kuliah S1",
  "sesi": {
    "nomor": 2,
    "judul": "Turunan & Gradien",
    "durasi_menit": 25
  },
  "bagian_materi": [
    {
      "judul": "1. Rumus & Kode",
      "isi_markdown": "Rumus: $\\frac{df}{dx} = \\beta \\theta$ dan kode:\\n\`\`\`python\\nprint('ok')\\n\`\`\`"
    }
  ]
}
\`\`\``;
    const res = importStudyAiOutput(emptyState, geminiOutput, now);
    expect(res.ok).toBe(true);
    expect(res.sessionNumber).toBe(2);
    const md = res.track?.modules[0].sections[0].isiMarkdown ?? '';
    expect(md).toContain('\\frac{df}{dx}');
    expect(md).toContain('\\beta');
    expect(md).toContain('\\theta');
    expect(md).toContain('```python');
  });

  it('replaces a single session version cleanly without storing duplicate versions', () => {
    const first = importStudyAiOutput(
      emptyState,
      JSON.stringify({
        judul_kurikulum: 'Fisika Dasar',
        target_kedalaman: 'SMA',
        sesi: { nomor: 1, judul: 'Kinematika v1', durasi_menit: 25 },
        bagian_materi: [{ judul: '1. Konsep', isi_markdown: 'Isi lama' }]
      }),
      now
    );
    expect(first.ok).toBe(true);
    const trackId = first.track!.id;
    const candidate = {
      ...first.track!.modules[0],
      title: 'Kinematika v2',
      sections: [{ judul: '1. Konsep', isiMarkdown: 'Isi baru lebih rapi' }]
    };

    const replaced = replaceModuleSessionVersion(first.state, trackId, candidate, now);
    const track = replaced.tracks?.find((t) => t.id === trackId);
    expect(track?.modules).toHaveLength(1);
    expect(track?.modules[0].title).toBe('Kinematika v2');
    expect(track?.modules[0].sections[0].isiMarkdown).toBe('Isi baru lebih rapi');
  });
});
