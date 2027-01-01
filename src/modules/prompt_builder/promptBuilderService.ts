import { generateId } from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  DEFAULT_PROMPT_CATEGORIES,
  DEFAULT_PROMPT_COMPONENTS,
  DEFAULT_PROMPT_TEMPLATES
} from './defaultPresets';
import {
  PROMPT_KIND_META,
  type PromptBuilderState,
  type PromptComponent,
  type PromptComponentKind,
  type PromptDraftInput,
  type PromptHistoryItem,
  type PromptTemplate,
  type PromptVariableDef
} from './types';

export const PROMPT_BUILDER_STORAGE_KEY = 'prompt_builder_v1';
const SHARE_START = '===WELLBEING_PROMPT_SHARE_START===';
const SHARE_END = '===WELLBEING_PROMPT_SHARE_END===';

const KIND_ORDER: PromptComponentKind[] = [
  'framework',
  'skill',
  'rule',
  'pipeline',
  'always_do',
  'avoid',
  'output_format',
  'good_example',
  'bad_example'
];

export function createEmptyDraft(): PromptDraftInput {
  return {
    task: '',
    context: '',
    attachments: [],
    selectedComponentIds: [],
    variableValues: {},
    customByKind: {},
    recommendation: '',
    expectedOutcome: '',
    outputStyle: 'markdown'
  };
}

export function createInitialPromptBuilderState(): PromptBuilderState {
  return {
    categories: [...DEFAULT_PROMPT_CATEGORIES],
    components: [...DEFAULT_PROMPT_COMPONENTS],
    templates: [...DEFAULT_PROMPT_TEMPLATES],
    history: []
  };
}

export function loadPromptBuilderState(
  storage: StorageAdapter = defaultStorage
): PromptBuilderState {
  const saved = storage.getItem<Partial<PromptBuilderState> | null>(
    PROMPT_BUILDER_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.components)) {
    const initial = createInitialPromptBuilderState();
    storage.setItem(PROMPT_BUILDER_STORAGE_KEY, initial);
    return initial;
  }
  const categories =
    Array.isArray(saved.categories) && saved.categories.length > 0
      ? saved.categories
      : [...DEFAULT_PROMPT_CATEGORIES];
  return {
    categories,
    components: saved.components,
    templates: Array.isArray(saved.templates) ? saved.templates : [...DEFAULT_PROMPT_TEMPLATES],
    history: Array.isArray(saved.history) ? saved.history : []
  };
}

export function savePromptBuilderState(
  state: PromptBuilderState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(PROMPT_BUILDER_STORAGE_KEY, state);
}

function resolveTemplateVariables(
  text: string,
  variables: PromptVariableDef[] | undefined,
  values: Record<string, string>
): string {
  if (!variables || variables.length === 0) return text;
  let result = text;
  for (const v of variables) {
    const raw = (values[v.key] ?? '').trim();
    const replacement = raw || `[${v.label}]`;
    result = result.split(`{{${v.key}}}`).join(replacement);
  }
  return result;
}

export function getActiveVariablesForDraft(
  draft: PromptDraftInput,
  components: PromptComponent[]
): PromptVariableDef[] {
  const selectedSet = new Set(draft.selectedComponentIds);
  const seen = new Set<string>();
  const vars: PromptVariableDef[] = [];
  for (const comp of components) {
    if (!selectedSet.has(comp.id) || !comp.variables) continue;
    for (const v of comp.variables) {
      if (!seen.has(v.key)) {
        seen.add(v.key);
        vars.push(v);
      }
    }
  }
  return vars;
}

export function assemblePrompt(
  draft: PromptDraftInput,
  components: PromptComponent[]
): {
  prompt: string;
  activeVariables: PromptVariableDef[];
  charCount: number;
  wordCount: number;
} {
  const activeVariables = getActiveVariablesForDraft(draft, components);
  const selectedSet = new Set(draft.selectedComponentIds);
  const selectedComponents = components.filter((c) => selectedSet.has(c.id));

  const sections: Array<{ title: string; xmlTag: string; body: string }> = [];

  for (const kind of KIND_ORDER) {
    const meta = PROMPT_KIND_META[kind];
    const picked = selectedComponents.filter((c) => c.kind === kind);
    const customText = (draft.customByKind[kind] ?? '').trim();
    const parts: string[] = [];

    for (const comp of picked) {
      const resolved = resolveTemplateVariables(
        comp.content.trim(),
        comp.variables,
        draft.variableValues
      );
      if (resolved) {
        parts.push(`- **${comp.title}:**\n  ${resolved.replace(/\n/g, '\n  ')}`);
      }
    }
    if (customText) {
      parts.push(`- **Tambahan Khusus:**\n  ${customText.replace(/\n/g, '\n  ')}`);
    }
    if (parts.length > 0) {
      sections.push({
        title: meta.sectionTitle,
        xmlTag: meta.xmlTag,
        body: parts.join('\n')
      });
    }
  }

  const validAttachments = draft.attachments.filter((a) => a.fileName.trim());
  if (validAttachments.length > 0) {
    const attLines = validAttachments.map((a) => {
      const purpose = a.purpose.trim() || 'Sebagai referensi pendukung';
      return `- **${a.fileName.trim()}** — Digunakan untuk: ${purpose}`;
    });
    sections.push({
      title: 'LAMPIRAN FILE YANG DIKIRIM',
      xmlTag: 'attachments',
      body: attLines.join('\n')
    });
  }

  if (draft.context.trim()) {
    sections.push({
      title: 'KONTEKS & INFORMASI PENDUKUNG',
      xmlTag: 'context',
      body: draft.context.trim()
    });
  }

  if (draft.recommendation.trim()) {
    sections.push({
      title: 'REKOMENDASI & ARAHAN PENDEKATAN',
      xmlTag: 'recommendations',
      body: draft.recommendation.trim()
    });
  }

  if (draft.expectedOutcome.trim()) {
    sections.push({
      title: 'HASIL YANG DIHARAPKAN',
      xmlTag: 'expected_outcome',
      body: draft.expectedOutcome.trim()
    });
  }

  if (draft.task.trim()) {
    sections.push({
      title: 'TUGAS UTAMA (YANG PERLU DIKERJAKAN)',
      xmlTag: 'task',
      body: draft.task.trim()
    });
  }

  const prompt =
    draft.outputStyle === 'xml'
      ? sections
          .map((s) => `<${s.xmlTag}>\n${s.body}\n</${s.xmlTag}>`)
          .join('\n\n')
      : sections.map((s) => `### ${s.title}\n${s.body}`).join('\n\n');

  const trimmed = prompt.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  return {
    prompt: trimmed,
    activeVariables,
    charCount: trimmed.length,
    wordCount
  };
}

export function addPromptCategory(
  state: PromptBuilderState,
  rawName: string
): { ok: boolean; state: PromptBuilderState; category?: string; error?: string } {
  const name = rawName.trim();
  if (!name) return { ok: false, state, error: 'Nama kategori tidak boleh kosong.' };
  const existing = state.categories.find(
    (c) => c.toLowerCase() === name.toLowerCase()
  );
  if (existing) return { ok: true, state, category: existing };
  return {
    ok: true,
    category: name,
    state: {
      ...state,
      categories: [...state.categories, name]
    }
  };
}

export function addPromptComponent(
  state: PromptBuilderState,
  input: {
    kind: PromptComponentKind;
    title: string;
    category: string;
    content: string;
    variables?: PromptVariableDef[];
  },
  now: Date = new Date()
): { ok: boolean; state: PromptBuilderState; component?: PromptComponent; error?: string } {
  const title = input.title.trim();
  const content = input.content.trim();
  const category = input.category.trim() || 'Umum';
  if (!title) return { ok: false, state, error: 'Judul komponen wajib diisi.' };
  if (!content) return { ok: false, state, error: 'Isi instruksi komponen wajib diisi.' };

  const catRes = addPromptCategory(state, category);
  const comp: PromptComponent = {
    id: generateId('pbc'),
    kind: input.kind,
    title,
    category: catRes.category ?? category,
    content,
    variables: input.variables?.filter((v) => v.key.trim() && v.label.trim()),
    isBuiltIn: false,
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    component: comp,
    state: {
      ...catRes.state,
      components: [comp, ...catRes.state.components]
    }
  };
}

export function updatePromptComponent(
  state: PromptBuilderState,
  id: string,
  updates: {
    kind?: PromptComponentKind;
    title?: string;
    category?: string;
    content?: string;
    variables?: PromptVariableDef[];
  }
): { ok: boolean; state: PromptBuilderState; error?: string } {
  const target = state.components.find((c) => c.id === id);
  if (!target) return { ok: false, state, error: 'Komponen tidak ditemukan.' };
  const nextTitle = updates.title !== undefined ? updates.title.trim() : target.title;
  const nextContent = updates.content !== undefined ? updates.content.trim() : target.content;
  if (!nextTitle) return { ok: false, state, error: 'Judul komponen wajib diisi.' };
  if (!nextContent) return { ok: false, state, error: 'Isi komponen wajib diisi.' };

  const nextCategory =
    updates.category !== undefined ? updates.category.trim() || 'Umum' : target.category;
  const catRes = addPromptCategory(state, nextCategory);

  return {
    ok: true,
    state: {
      ...catRes.state,
      components: catRes.state.components.map((c) =>
        c.id === id
          ? {
              ...c,
              kind: updates.kind ?? c.kind,
              title: nextTitle,
              category: catRes.category ?? nextCategory,
              content: nextContent,
              variables:
                updates.variables !== undefined
                  ? updates.variables.filter((v) => v.key.trim() && v.label.trim())
                  : c.variables
            }
          : c
      )
    }
  };
}

export function deletePromptComponent(
  state: PromptBuilderState,
  id: string
): PromptBuilderState {
  return {
    ...state,
    components: state.components.filter((c) => c.id !== id)
  };
}

export function savePromptTemplate(
  state: PromptBuilderState,
  input: {
    name: string;
    category: string;
    description?: string;
    draft: PromptDraftInput;
  },
  now: Date = new Date()
): { ok: boolean; state: PromptBuilderState; template?: PromptTemplate; error?: string } {
  const name = input.name.trim();
  if (!name) return { ok: false, state, error: 'Nama template wajib diisi.' };
  const category = input.category.trim() || 'Umum';
  const catRes = addPromptCategory(state, category);
  const template: PromptTemplate = {
    id: generateId('pbt'),
    name,
    category: catRes.category ?? category,
    description: input.description?.trim() || undefined,
    draft: input.draft,
    isBuiltIn: false,
    createdAt: now.toISOString()
  };
  return {
    ok: true,
    template,
    state: {
      ...catRes.state,
      templates: [template, ...catRes.state.templates]
    }
  };
}

export function updatePromptTemplate(
  state: PromptBuilderState,
  templateId: string,
  updates: {
    name?: string;
    category?: string;
    description?: string;
    draft?: PromptDraftInput;
  }
): { ok: boolean; state: PromptBuilderState; error?: string } {
  const target = state.templates.find((t) => t.id === templateId);
  if (!target) return { ok: false, state, error: 'Template tidak ditemukan.' };
  const nextName = updates.name !== undefined ? updates.name.trim() : target.name;
  if (!nextName) return { ok: false, state, error: 'Nama template wajib diisi.' };
  const nextCat =
    updates.category !== undefined ? updates.category.trim() || 'Umum' : target.category;
  const catRes = addPromptCategory(state, nextCat);

  return {
    ok: true,
    state: {
      ...catRes.state,
      templates: catRes.state.templates.map((t) =>
        t.id === templateId
          ? {
              ...t,
              name: nextName,
              category: catRes.category ?? nextCat,
              description:
                updates.description !== undefined
                  ? updates.description.trim() || undefined
                  : t.description,
              draft: updates.draft ?? t.draft
            }
          : t
      )
    }
  };
}

export function deletePromptTemplate(
  state: PromptBuilderState,
  templateId: string
): PromptBuilderState {
  return {
    ...state,
    templates: state.templates.filter((t) => t.id !== templateId)
  };
}

export function recordPromptHistory(
  state: PromptBuilderState,
  draft: PromptDraftInput,
  renderedPrompt: string,
  now: Date = new Date(),
  finalOutput?: string
): PromptBuilderState {
  if (!renderedPrompt.trim()) return state;
  const titleSource = draft.task.trim() || draft.context.trim() || 'Prompt Tanpa Judul';
  const title =
    titleSource.length > 60 ? `${titleSource.slice(0, 57)}...` : titleSource;
  const item: PromptHistoryItem = {
    id: generateId('pbh'),
    title,
    renderedPrompt,
    finalOutput: finalOutput?.trim() || undefined,
    draft,
    createdAt: now.toISOString()
  };
  return {
    ...state,
    history: [item, ...state.history].slice(0, 15)
  };
}

export function deletePromptHistoryItem(
  state: PromptBuilderState,
  historyId: string
): PromptBuilderState {
  return {
    ...state,
    history: state.history.filter((h) => h.id !== historyId)
  };
}

export function clearPromptHistoryOutput(
  state: PromptBuilderState,
  historyId: string
): PromptBuilderState {
  return {
    ...state,
    history: state.history.map((h) =>
      h.id === historyId ? { ...h, finalOutput: undefined } : h
    )
  };
}

export function exportPromptBundle(
  components: PromptComponent[],
  templates: PromptTemplate[] = []
): string {
  const payload = {
    format: 'wellbeing_prompt_bundle_v1',
    exportedAt: new Date().toISOString(),
    components: components.map((c) => ({
      kind: c.kind,
      title: c.title,
      category: c.category,
      content: c.content,
      variables: c.variables
    })),
    templates: templates.map((t) => ({
      name: t.name,
      category: t.category,
      description: t.description,
      draft: t.draft
    }))
  };
  return `${SHARE_START}\n${JSON.stringify(payload, null, 2)}\n${SHARE_END}`;
}

export function importPromptBundle(
  state: PromptBuilderState,
  rawText: string,
  now: Date = new Date()
): {
  ok: boolean;
  state: PromptBuilderState;
  importedComponents: number;
  importedTemplates: number;
  error?: string;
} {
  let jsonCandidate = rawText.trim();
  const startIdx = jsonCandidate.indexOf(SHARE_START);
  const endIdx = jsonCandidate.indexOf(SHARE_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    jsonCandidate = jsonCandidate.slice(startIdx + SHARE_START.length, endIdx).trim();
  } else {
    const firstBrace = jsonCandidate.indexOf('{');
    const lastBrace = jsonCandidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      jsonCandidate = jsonCandidate.slice(firstBrace, lastBrace + 1);
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonCandidate);
  } catch {
    return {
      ok: false,
      state,
      importedComponents: 0,
      importedTemplates: 0,
      error: 'Format JSON tidak valid. Pastikan Anda menyalin seluruh blok hasil share/AI.'
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      state,
      importedComponents: 0,
      importedTemplates: 0,
      error: 'Struktur data import tidak dikenali.'
    };
  }

  const obj = parsed as Record<string, unknown>;
  const rawComponents: Array<Record<string, unknown>> = Array.isArray(obj.components)
    ? obj.components
    : typeof obj.kind === 'string' && typeof obj.title === 'string'
      ? [obj]
      : [];
  const rawTemplates: Array<Record<string, unknown>> = Array.isArray(obj.templates)
    ? obj.templates
    : [];

  let nextState = state;
  let importedComponents = 0;
  let importedTemplates = 0;

  for (const rc of rawComponents) {
    const kind = rc.kind as PromptComponentKind;
    if (!kind || !PROMPT_KIND_META[kind]) continue;
    const title = typeof rc.title === 'string' ? rc.title.trim() : '';
    const content = typeof rc.content === 'string' ? rc.content.trim() : '';
    const category = typeof rc.category === 'string' ? rc.category.trim() || 'Umum' : 'Umum';
    if (!title || !content) continue;

    const already = nextState.components.some(
      (c) => c.kind === kind && c.title.toLowerCase() === title.toLowerCase()
    );
    if (already) continue;

    const variables = Array.isArray(rc.variables)
      ? rc.variables
          .filter(
            (v): v is PromptVariableDef =>
              Boolean(v) &&
              typeof (v as PromptVariableDef).key === 'string' &&
              typeof (v as PromptVariableDef).label === 'string'
          )
          .map((v) => ({
            key: v.key.trim(),
            label: v.label.trim(),
            placeholder: v.placeholder
          }))
      : undefined;

    const res = addPromptComponent(
      nextState,
      { kind, title, category, content, variables },
      now
    );
    if (res.ok) {
      nextState = res.state;
      importedComponents++;
    }
  }

  for (const rt of rawTemplates) {
    const name = typeof rt.name === 'string' ? rt.name.trim() : '';
    const category = typeof rt.category === 'string' ? rt.category.trim() || 'Umum' : 'Umum';
    const draft = rt.draft as PromptDraftInput | undefined;
    if (!name || !draft || typeof draft !== 'object') continue;
    const res = savePromptTemplate(
      nextState,
      {
        name,
        category,
        description: typeof rt.description === 'string' ? rt.description : undefined,
        draft: {
          ...createEmptyDraft(),
          ...draft
        }
      },
      now
    );
    if (res.ok) {
      nextState = res.state;
      importedTemplates++;
    }
  }

  if (importedComponents === 0 && importedTemplates === 0) {
    return {
      ok: false,
      state,
      importedComponents: 0,
      importedTemplates: 0,
      error: 'Tidak ada komponen/template baru yang ditemukan (atau judul sudah ada).'
    };
  }

  return {
    ok: true,
    state: nextState,
    importedComponents,
    importedTemplates
  };
}

export function buildComponentGeneratorPrompt(input: {
  kinds: PromptComponentKind[];
  category: string;
  goal: string;
  allowMultiple: boolean;
  askClarifyingFirst: boolean;
  extraFieldsHint: string;
}): string {
  const validKinds: PromptComponentKind[] =
    input.kinds.length > 0 ? input.kinds : ['rule'];
  const kindLabels = validKinds.map((k) => `${PROMPT_KIND_META[k].label} ("${k}")`).join(', ');
  const goal =
    input.goal.trim() ||
    `Membuat ${validKinds.map((k) => PROMPT_KIND_META[k].label).join(' & ')} untuk kasus ${input.category}`;

  return [
    `Saya ingin Anda membuatkan komponen prompt berkualitas tinggi untuk kategori/kasus: "${input.category}".`,
    `Jenis komponen yang dibutuhkan: ${kindLabels}.`,
    input.allowMultiple
      ? 'Anda BOLEH dan DISARANKAN membuat lebih dari 1 komponen sekaligus (mis. beberapa Skill, Rule, Framework, atau Pipeline yang saling melengkapi) di dalam array "components".'
      : 'Buat 1 komponen yang paling tajam dan komprehensif di dalam array "components".',
    `Tujuan komponen: ${goal}`,
    input.extraFieldsHint.trim()
      ? `Sertakan variabel form dinamis ({{nama_variabel}}) agar pengguna mengisi detail berikut saat memakai komponen ini: ${input.extraFieldsHint.trim()}`
      : 'Jika relevan, Anda boleh menyertakan 1–3 variabel form dinamis dengan format {{nama_variabel}} pada teks instruksi dan mendefinisikannya di array "variables".',
    input.askClarifyingFirst
      ? 'PENTING: Jika tujuan di atas masih terlalu umum untuk menghasilkan aturan yang tajam, ajukan 3 pertanyaan klarifikasi terlebih dahulu sebelum mengeluarkan JSON. Jika sudah cukup jelas, langsung keluarkan blok JSON berikut.'
      : '',
    '',
    'Nilai "kind" yang valid: "framework", "skill", "rule", "pipeline", "always_do", "avoid", "output_format", "good_example", "bad_example".',
    'Keluarkan hasil HANYA dalam format berikut agar bisa langsung di-import ke aplikasi saya:',
    SHARE_START,
    '{',
    '  "format": "wellbeing_prompt_bundle_v1",',
    '  "components": [',
    '    {',
    `      "kind": "${validKinds[0]}",`,
    '      "title": "Judul singkat & jelas",',
    `      "category": "${input.category}",`,
    '      "content": "Isi instruksi lengkap, tajam, dan siap pakai...",',
    '      "variables": [',
    '        { "key": "contoh_key", "label": "Label isian untuk pengguna", "placeholder": "mis. ..." }',
    '      ]',
    '    }',
    '  ]',
    '}',
    SHARE_END
  ]
    .filter(Boolean)
    .join('\n');
}

const REFINED_PROMPT_START = '===PROMPT_BARU_START===';
const REFINED_PROMPT_END = '===PROMPT_BARU_END===';

export function buildCrossAiReviewPrompt(input: {
  oldPrompt: string;
  aiOutput: string;
  userComplaint?: string;
}): string {
  const oldPrompt = input.oldPrompt.trim() || '(Prompt lama belum diisi)';
  const aiOutput = input.aiOutput.trim() || '(Keluaran AI belum ditempel)';
  const complaint = (input.userComplaint ?? '').trim();

  return [
    'Anda adalah Evaluator & Prompt Engineer Independen.',
    'Tugas Anda adalah menilai secara kritis hasil jawaban dari AI lain, menemukan masalah/celah pada jawaban maupun pada prompt lamanya, lalu menyusun PROMPT BARU yang jauh lebih baik agar bisa saya kirimkan ulang ke AI awal atau sesi AI baru.',
    '',
    '=== PROMPT LAMA YANG SAYA KIRIM ===',
    oldPrompt,
    '',
    '=== JAWABAN / KELUARAN AI YANG INGIN DINILAI ===',
    aiOutput,
    complaint ? `\n=== KELUHAN / KEKURANGAN YANG SAYA RASAKAN ===\n${complaint}` : '',
    '',
    '=== INSTRUKSI PENILAIAN & PERBAIKAN ===',
    '1. **Penilaian & Kritik Tajam:** Jelaskan apa saja masalah, celah logika, asumsi keliru, bagian yang meleset dari prompt lama, atau hal yang terlewat dari jawaban AI tersebut.',
    '2. **Diagnosa Prompt Lama:** Jelaskan mengapa prompt lama memicu jawaban yang kurang optimal (mis. kurang batasan, format output kurang tegas, kurang konteks).',
    '3. **Prompt Baru Siap Kirim:** Buat versi PROMPT BARU yang sudah diperbaiki total (menutup seluruh celah di atas) dan WAJIB bungkus prompt baru tersebut di antara penanda persis berikut agar mudah saya salin:',
    REFINED_PROMPT_START,
    '(tulis prompt baru lengkap yang siap langsung saya salin & kirim ke AI lain/sesi baru)',
    REFINED_PROMPT_END
  ]
    .filter(Boolean)
    .join('\n');
}

export function extractRefinedPromptFromReview(rawReview: string): {
  critique: string;
  refinedPrompt: string;
} {
  const text = rawReview.trim();
  if (!text) return { critique: '', refinedPrompt: '' };

  const startIdx = text.indexOf(REFINED_PROMPT_START);
  const endIdx = text.indexOf(REFINED_PROMPT_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const refined = text
      .slice(startIdx + REFINED_PROMPT_START.length, endIdx)
      .trim();
    const critique = (
      text.slice(0, startIdx) +
      '\n' +
      text.slice(endIdx + REFINED_PROMPT_END.length)
    ).trim();
    return { critique, refinedPrompt: refined };
  }

  // Fallback: fenced code block if AI wrapped the new prompt in ```
  const fenceMatch = text.match(/```(?:markdown|text|prompt)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]?.trim()) {
    const refined = fenceMatch[1].trim();
    const critique = text.replace(fenceMatch[0], '').trim();
    return { critique, refinedPrompt: refined };
  }

  return { critique: text, refinedPrompt: '' };
}

export function buildSessionAFollowUpFromReview(input: {
  oldPrompt: string;
  rawReview: string;
  hasSessionAHistory: boolean;
}): string {
  const raw = input.rawReview.trim();
  if (!raw) return '';

  const { critique, refinedPrompt } = extractRefinedPromptFromReview(raw);
  if (refinedPrompt) {
    if (!input.hasSessionAHistory) return refinedPrompt;
    return [
      'Berikut hasil kritik & evaluasi independen terhadap jawaban sebelumnya beserta arahan perbaikan:',
      critique ? `\n=== HASIL KRITIK ===\n${critique}` : '',
      `\n=== PROMPT / ARAHAN PERBAIKAN ===\n${refinedPrompt}`,
      '\nSilakan susun ulang jawaban yang lebih akurat, lengkap, dan bebas dari celah di atas.'
    ]
      .filter(Boolean)
      .join('\n');
  }

  const feedback = critique || raw;
  if (input.hasSessionAHistory) {
    return `Perbaiki dan sempurnakan jawaban sebelumnya berdasarkan hasil kritik berikut:\n\n${feedback}`;
  }
  const basePrompt = input.oldPrompt.trim();
  return basePrompt
    ? `${basePrompt}\n\n=== PERBAIKAN BERDASARKAN HASIL KRITIK ===\n${feedback}`
    : feedback;
}
