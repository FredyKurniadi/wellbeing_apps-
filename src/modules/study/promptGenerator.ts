import type {
  CustomQAField,
  ImportedDiagnosticQuestion,
  ImportedOverview,
  ModuleQuizItem,
  ModuleRoadmapItem,
  ModuleSection,
  SavedCurriculumTrack,
  SavedStudyModule,
  Stage1DiagnosticInput,
  Stage2StudyModuleInput
} from './types';

function optionalText(val: string | undefined, fallback: string = 'Tidak ditentukan'): string {
  const trimmed = (val ?? '').trim();
  return trimmed || fallback;
}

function extractJsonCandidate(rawText: string, markerName: string): string {
  const trimmed = rawText.trim();
  // Toleran terhadap == atau === di sekitar marker
  const markerRegex = new RegExp(
    `={2,}\\s*${markerName}_START\\s*={2,}([\\s\\S]*?)={2,}\\s*${markerName}_END\\s*={2,}`,
    'i'
  );
  const markerMatch = trimmed.match(markerRegex);
  let inner = markerMatch ? markerMatch[1].trim() : trimmed;

  // Strip hanya outer markdown code fence agar ```python di dalam isi_markdown tidak memotong JSON
  if (inner.startsWith('```')) {
    inner = inner.replace(/^```(?:json)?\s*\r?\n?/i, '');
    const lastFence = inner.lastIndexOf('```');
    if (lastFence !== -1) {
      inner = inner.slice(0, lastFence).trim();
    }
  }

  // Ambil objek JSON terluar dari '{' pertama ke '}' terakhir
  const firstBrace = inner.indexOf('{');
  const lastBrace = inner.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return inner.slice(firstBrace, lastBrace + 1);
  }
  return inner;
}
function formatCustomFields(fields: readonly CustomQAField[] | undefined) {
  if (!fields) return [];
  return fields
    .map((f) => ({
      pertanyaan: f.question.trim(),
      jawaban: f.answer.trim() || 'Tidak diisi'
    }))
    .filter((f) => f.pertanyaan.length > 0);
}

/**
 * TAHAP 1 (Starter Prompt 1 — General & Deterministik):
 * Meminta AI web menjelaskan sekilas topik secara T-Shaped (jika masih asing)
 * DAN menghasilkan daftar pertanyaan diagnostik dalam format JSON agar bisa di-import ke web.
 */
export function buildDiagnosticQuestionsPrompt(input: Stage1DiagnosticInput): {
  ok: boolean;
  prompt: string;
  error?: string;
} {
  const topic = input.topic.trim();
  if (!topic) {
    return { ok: false, prompt: '', error: 'Topik yang ingin dipelajari wajib diisi.' };
  }

  const qaList = [
    {
      pertanyaan: 'Topik atau bidang apa yang ingin dipelajari?',
      jawaban: topic
    },
    {
      pertanyaan: 'Seberapa dalam tingkat pembelajaran yang diinginkan?',
      jawaban: input.specificField?.trim()
        ? `${input.depthLevel} (${input.specificField.trim()})`
        : input.depthLevel
    },
    {
      pertanyaan: 'Apa tujuan atau alasan ingin mempelajari topik ini? (opsional)',
      jawaban: optionalText(input.learningGoal)
    },
    {
      pertanyaan: 'Apa yang sudah diketahui sejauh ini? (opsional)',
      jawaban: optionalText(input.currentKnowledge, 'Belum tahu / baru mulai')
    },
    {
      pertanyaan: 'Bahasa yang digunakan',
      jawaban: optionalText(input.language, 'Bahasa Indonesia')
    },
    ...formatCustomFields(input.customFields)
  ];

  const payload = {
    tahap: '1_diagnostik_dan_gambaran_awal',
    pertanyaan_dan_jawaban_pengguna: qaList
  };

  const prePrompt = `Anda adalah Mentor Pembelajaran & Perancang Kurikulum Mandiri lintas bidang ilmu.
Saya ingin belajar mandiri menggunakan metode **2 Tahap**. Pada **Tahap 1** ini, saya membutuhkan gambaran awal sekaligus daftar pertanyaan diagnostik agar materi belajar nanti benar-benar pas dengan kebutuhan saya.

Berikut data konteks saya dalam format JSON:`;

  const postPrompt = `INSTRUKSI KETAT FORMAT OUTPUT (WAJIB DIPATUHI):
1. DILARANG menulis teks pengantar, sapaan, penjelasan, atau penutup di luar blok JSON.
2. SELURUH respons Anda WAJIB hanya berupa **1 blok kode JSON valid** (\`\`\`json ... \`\`\`) agar pengguna cukup **1x Copy-Paste** ke aplikasi web.
3. Isi \`gambaran_awal\` dengan penjelasan singkat T-Shaped (meluas & mendalam), dan isi \`fields\` dengan 5–8 pertanyaan diagnostik (semua pertanyaan bersifat opsional bagi pengguna).
4. Nilai \`tipe\` yang diizinkan hanya: \`"text"\`, \`"textarea"\`, \`"select"\`, \`"multiselect"\`, atau \`"number"\`.
5. Jangan mengarang fakta/regulasi fiktif, dan pastikan JSON 100% valid (tanpa komentar atau trailing comma).

KEMBALIKAN HANYA BLOK JSON PERSIS BERIKUT:

\`\`\`json
{
  "format": "wellbeing_form_v1",
  "gambaran_awal": {
    "definisi_sederhana": "Jelaskan maksud topik ini dalam 2-3 kalimat bebas jargon.",
    "meluas_peta_dan_prasyarat": "Topik ini bagian dari bidang apa & prasyarat dasarnya apa?",
    "mendalam_inti": "Inti utama yang dipelajari pada level kedalaman target."
  },
  "fields": [
    {
      "id": "q1",
      "pertanyaan": "Pertanyaan pilihan tunggal?",
      "tipe": "select",
      "opsi": ["Pilihan A", "Pilihan B", "Pilihan C"],
      "placeholder": "Pilih salah satu (opsional)"
    },
    {
      "id": "q2",
      "pertanyaan": "Pertanyaan multi-pilihan?",
      "tipe": "multiselect",
      "opsi": ["Fokus 1", "Fokus 2", "Fokus 3"],
      "placeholder": "Pilih satu atau lebih (opsional)"
    },
    {
      "id": "q3",
      "pertanyaan": "Pertanyaan isian bebas?",
      "tipe": "textarea",
      "placeholder": "Contoh singkat jawaban..."
    }
  ]
}
\`\`\``;

  return {
    ok: true,
    prompt: `${prePrompt}\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n\n${postPrompt}`
  };
}

const VALID_FIELD_TYPES = new Set([
  'text',
  'textarea',
  'select',
  'multiselect',
  'number'
]);

/**
 * Mengurai format khusus (===WELLBEING_FORM_START===...===WELLBEING_FORM_END=== atau JSON)
 * dari AI Tahap 1 menjadi daftar field form dinamis untuk dijawab di Tahap 2.
 */
export function parseImportedQuestionsJson(rawText: string): {
  ok: boolean;
  overview?: ImportedOverview;
  questions: ImportedDiagnosticQuestion[];
  error?: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      questions: [],
      error: 'Tempelkan respons/format form dari AI terlebih dahulu.'
    };
  }

  const jsonCandidate = extractJsonCandidate(trimmed, 'WELLBEING_FORM');

  try {
    const parsed = JSON.parse(jsonCandidate) as unknown;
    let items: unknown[] = [];
    let overview: ImportedOverview | undefined;

    if (Array.isArray(parsed)) {
      items = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as {
        gambaran_awal?: Record<string, unknown>;
        fields?: unknown[];
        pertanyaan?: unknown[];
      };
      if (obj.gambaran_awal && typeof obj.gambaran_awal === 'object') {
        overview = {
          definisiSederhana: String(obj.gambaran_awal.definisi_sederhana ?? '').trim(),
          meluasPetaDanPrasyarat: String(
            obj.gambaran_awal.meluas_peta_dan_prasyarat ?? ''
          ).trim(),
          mendalamInti: String(obj.gambaran_awal.mendalam_inti ?? '').trim()
        };
      }
      if (Array.isArray(obj.fields)) items = obj.fields;
      else if (Array.isArray(obj.pertanyaan)) items = obj.pertanyaan;
      else {
        return {
          ok: false,
          questions: [],
          error: 'Struktur JSON harus memiliki array "fields" atau "pertanyaan".'
        };
      }
    }

    const questions: ImportedDiagnosticQuestion[] = items
      .map((item, idx): ImportedDiagnosticQuestion | null => {
        if (typeof item === 'string') {
          return {
            id: `q${idx + 1}`,
            question: item.trim(),
            type: 'text' as const,
            options: [],
            required: false,
            placeholder: 'Tulis jawaban Anda...',
            answer: '',
            selectedOptions: [] as string[]
          };
        }
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          const qText = String(obj.pertanyaan ?? obj.question ?? obj.label ?? '').trim();
          const rawType = String(obj.tipe ?? obj.type ?? 'text').toLowerCase().trim();
          const type = VALID_FIELD_TYPES.has(rawType)
            ? (rawType as ImportedDiagnosticQuestion['type'])
            : 'text';
          const rawOpts = obj.opsi ?? obj.options;
          const options = Array.isArray(rawOpts)
            ? rawOpts.map((o) => String(o).trim()).filter(Boolean)
            : [];
          const normalizedType =
            (type === 'select' || type === 'multiselect') && options.length === 0
              ? 'text'
              : type;
          const phText = String(
            obj.placeholder ?? obj.contoh_jawaban ?? 'Tulis jawaban Anda...'
          ).trim();
          const idText = String(obj.id ?? `q${idx + 1}`).trim();
          return {
            id: idText || `q${idx + 1}`,
            question: qText,
            type: normalizedType,
            options,
            required: false,
            placeholder: phText,
            answer: '',
            selectedOptions: [] as string[]
          };
        }
        return null;
      })
      .filter((q): q is ImportedDiagnosticQuestion => Boolean(q && q.question));

    if (questions.length === 0) {
      return {
        ok: false,
        questions: [],
        error: 'Tidak ada field pertanyaan valid yang ditemukan.'
      };
    }

    return { ok: true, overview, questions };
  } catch {
    return {
      ok: false,
      questions: [],
      error:
        'Format tidak valid. Pastikan menyalin blok ===WELLBEING_FORM_START=== ... ===WELLBEING_FORM_END=== (atau JSON) secara utuh.'
    };
  }
}

/**
 * TAHAP 2 (Starter Prompt 2 — General & Deterministik):
 * Menggabungkan konteks dasar + jawaban pertanyaan diagnostik + custom Q&A fields
 * menjadi Pre-Prompt + JSON + Post-Prompt untuk menghasilkan modul belajar mandiri.
 */
export function buildPersonalizedStudyPrompt(input: Stage2StudyModuleInput): {
  ok: boolean;
  prompt: string;
  error?: string;
} {
  const topic = input.topic.trim();
  if (!topic) {
    return { ok: false, prompt: '', error: 'Topik utama wajib diisi.' };
  }

  const duration =
    input.pomodoroMinutes && input.pomodoroMinutes > 0 ? input.pomodoroMinutes : 25;

  const diagnosticQA = input.diagnosticAnswers.map((q) => ({
    id: q.id,
    pertanyaan: q.question,
    jawaban:
      q.type === 'multiselect'
        ? q.selectedOptions && q.selectedOptions.length > 0
          ? q.selectedOptions
          : ['Belum dipilih']
        : q.answer.trim() || 'Belum dijawab / bebas'
  }));

  const payload = {
    tahap: '2_pembuatan_peta_dan_modul_belajar',
    konteks_umum: [
      { pertanyaan: 'Topik yang dipelajari', jawaban: topic },
      {
        pertanyaan: 'Target kedalaman belajar',
        jawaban: input.specificField?.trim()
          ? `${input.depthLevel} (${input.specificField.trim()})`
          : input.depthLevel
      },
      {
        pertanyaan: 'Tujuan belajar (opsional)',
        jawaban: optionalText(input.learningGoal)
      },
      {
        pertanyaan: 'Prasyarat yang sudah dikuasai (opsional)',
        jawaban: optionalText(input.prerequisitesKnown, 'Mulai dari dasar yang diperlukan')
      },
      {
        pertanyaan: 'Durasi 1 sesi fokus Pomodoro (menit)',
        jawaban: duration
      },
      {
        pertanyaan: 'Fokus gaya materi yang diinginkan',
        jawaban:
          input.focusAreas.length > 0
            ? input.focusAreas
            : ['Analogi Awam', 'Konsep Inti', 'Contoh Nyata', 'Latihan & Cek Pemahaman']
      },
      {
        pertanyaan: 'Batasan atau hal yang perlu dihindari (opsional)',
        jawaban: optionalText(input.avoidOrConstraints, 'Tidak ada')
      },
      {
        pertanyaan: 'Bahasa modul',
        jawaban: optionalText(input.language, 'Bahasa Indonesia')
      }
    ],
    jawaban_diagnostik: diagnosticQA,
    pertanyaan_tambahan_pengguna: formatCustomFields(input.customFields)
  };

  const prePrompt = `Anda adalah Instructional Designer & Tutor Ahli yang menyusun materi belajar mandiri lintas disiplin ilmu secara **T-Shaped (Meluas & Mendalam)** dan terkalibrasi tepat pada kedalaman yang diminta pengguna.

Berikut adalah profil lengkap, jawaban diagnostik, dan pertanyaan tambahan dari pengguna dalam format JSON:`;

  const postPrompt = `INSTRUKSI KETAT FORMAT OUTPUT (WAJIB DIPATUHI):
1. DILARANG menulis teks pengantar, sapaan, atau penutup di luar blok JSON.
2. Pada tahap ini, JANGAN tulis isi materi modulnya dulu—susun **DAFTAR LENGKAP MODUL KURIKULUM** saja (biasanya 6–15 modul tergantung luas topik dan kedalaman target), di mana **masing-masing modul dirancang untuk 1 sesi Pomodoro (~${duration} menit)** secara **T-Shaped (meluas & mendalam)**.
3. SELURUH respons Anda WAJIB hanya berupa **1 blok kode JSON valid** (\`\`\`json ... \`\`\`) agar pengguna cukup **1x Copy-Paste** ke aplikasi web.
4. Aplikasi web saya akan mem-parse daftar modul ini lalu otomatis membuatkan prompt satu per satu untuk setiap modul.
5. Jangan mengarang fakta/regulasi fiktif dan pastikan JSON 100% valid.

KEMBALIKAN HANYA BLOK JSON PERSIS BERIKUT:

\`\`\`json
{
  "format": "wellbeing_roadmap_v1",
  "judul_kurikulum": "Judul Kurikulum Lengkap",
  "target_kedalaman": "${input.depthLevel}",
  "modules": [
    {
      "sesi_ke": 1,
      "judul": "Judul Modul 1",
      "ringkasan": "Fokus & tujuan utama modul 1 (25 menit)",
      "prasyarat": []
    },
    {
      "sesi_ke": 2,
      "judul": "Judul Modul 2",
      "ringkasan": "Fokus & tujuan utama modul 2 (25 menit)",
      "prasyarat": ["Modul 1"]
    }
  ]
}
\`\`\``;

  return {
    ok: true,
    prompt: `${prePrompt}\n\n\`\`\`json\n${JSON.stringify(payload, null, 2)}\n\`\`\`\n\n${postPrompt}`
  };
}

function safeParseAiJsonObject(candidate: string): Record<string, unknown> {
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    // Perbaiki koma berlebih di akhir objek/array serta newline & backslash LaTeX di dalam string JSON
    const repaired = candidate.replace(/,\s*([}\]])/g, '$1');
    let out = '';
    let inString = false;
    let escaped = false;
    for (let i = 0; i < repaired.length; i++) {
      const ch = repaired[i];
      if (escaped) {
        const rest = repaired.slice(i);
        if ('"\\/u'.includes(ch)) {
          out += '\\' + ch;
        } else if (ch === 'f' || ch === 'b') {
          // Dalam JSON Markdown/LaTeX, \f dan \b hampir selalu perintah LaTeX (\frac, \beta, \begin)
          out += '\\\\' + ch;
        } else if (ch === 't' && /^[a-zA-Z]/.test(rest.slice(1))) {
          out += '\\\\t';
        } else if (ch === 'r' && /^[a-mo-zA-Z]/.test(rest.slice(1))) {
          out += '\\\\r';
        } else if (
          ch === 'n' &&
          /^(?:abla|eq|eg|exists|atural|otin|parallel|subset|ewline|oindent|ormalsize|(?:u|i)(?![a-zA-Z]))/.test(
            rest.slice(1)
          )
        ) {
          out += '\\\\n';
        } else if ('bfnrt'.includes(ch)) {
          out += '\\' + ch;
        } else {
          out += '\\\\' + ch;
        }
        escaped = false;
        continue;
      }
      if (ch === '\\' && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        out += ch;
        continue;
      }
      if (inString && ch === '\n') {
        out += '\\n';
        continue;
      }
      if (inString && ch === '\r') {
        out += '\\r';
        continue;
      }
      if (inString && ch === '\t') {
        out += '\\t';
        continue;
      }
      out += ch;
    }
    return JSON.parse(out) as Record<string, unknown>;
  }
}

/**
 * Mengurai output Daftar Modul Kurikulum dari AI (===WELLBEING_ROADMAP_START=== ... ===WELLBEING_ROADMAP_END===).
 */
export function parseImportedRoadmapJson(rawText: string): {
  ok: boolean;
  curriculumTitle?: string;
  depthLevel?: string;
  roadmap?: ModuleRoadmapItem[];
  error?: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Tempelkan daftar modul JSON dari AI terlebih dahulu.' };
  }

  const jsonCandidate = extractJsonCandidate(trimmed, 'WELLBEING_ROADMAP');

  try {
    const parsed = safeParseAiJsonObject(jsonCandidate);
    const rawList = Array.isArray(parsed.modules)
      ? parsed.modules
      : Array.isArray(parsed.roadmap)
        ? parsed.roadmap
        : [];

    const roadmap: ModuleRoadmapItem[] = rawList
      .map((r, idx): ModuleRoadmapItem | null => {
        if (!r || typeof r !== 'object') return null;
        const item = r as Record<string, unknown>;
        const judul = String(item.judul ?? '').trim();
        if (!judul) return null;
        const prasyarat = Array.isArray(item.prasyarat)
          ? item.prasyarat.map((p) => String(p).trim()).filter(Boolean)
          : [];
        return {
          sesiKe: Number(item.sesi_ke ?? idx + 1) || idx + 1,
          judul,
          ringkasan: String(item.ringkasan ?? '').trim(),
          prasyarat
        };
      })
      .filter((x): x is ModuleRoadmapItem => Boolean(x));

    if (roadmap.length === 0) {
      return {
        ok: false,
        error: 'JSON tidak memiliki daftar "modules" atau "roadmap" yang valid.'
      };
    }

    return {
      ok: true,
      curriculumTitle: String(parsed.judul_kurikulum ?? 'Kurikulum Belajar').trim(),
      depthLevel: String(parsed.target_kedalaman ?? 'Umum').trim(),
      roadmap
    };
  } catch {
    return {
      ok: false,
      error:
        'Format daftar modul tidak valid. Pastikan menyalin blok ===WELLBEING_ROADMAP_START=== ... ===WELLBEING_ROADMAP_END===.'
    };
  }
}

/**
 * Mengurai output Full JSON modul belajar dari AI (===WELLBEING_MODULE_START=== ... ===WELLBEING_MODULE_END===).
 */
export function parseImportedModuleJson(
  rawText: string,
  now: Date = new Date()
): {
  ok: boolean;
  curriculumTitle?: string;
  depthLevel?: string;
  roadmap?: ModuleRoadmapItem[];
  module?: SavedStudyModule;
  error?: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Tempelkan output modul dari AI terlebih dahulu.' };
  }

  const jsonCandidate = extractJsonCandidate(trimmed, 'WELLBEING_MODULE');

  try {
    const parsed = safeParseAiJsonObject(jsonCandidate);
    const sesiObj = (parsed.sesi ?? {}) as Record<string, unknown>;
    const rawSections = Array.isArray(parsed.bagian_materi)
      ? parsed.bagian_materi
      : Array.isArray(parsed.sections)
        ? parsed.sections
        : [];

    const sections: ModuleSection[] = rawSections
      .map((s) => {
        if (!s || typeof s !== 'object') return null;
        const item = s as Record<string, unknown>;
        const judul = String(item.judul ?? item.title ?? '').trim();
        const isiMarkdown = String(
          item.isi_markdown ?? item.isi ?? item.content ?? ''
        )
          .replace(/\r\n/g, '\n')
          .replace(/\u0008/g, '\\b')
          .replace(/\u000c/g, '\\f')
          .replace(/([^\n])\t(?=[a-zA-Z])/g, '$1\\t')
          .replace(/\r(?=[a-mo-zA-Z])/g, '\\r')
          .trim();
        return judul && isiMarkdown ? { judul, isiMarkdown } : null;
      })
      .filter((x): x is ModuleSection => Boolean(x));

    if (sections.length === 0) {
      return {
        ok: false,
        error: 'JSON tidak memiliki array "bagian_materi" yang valid.'
      };
    }

    const rawRoadmap = Array.isArray(parsed.roadmap) ? parsed.roadmap : [];
    const roadmap: ModuleRoadmapItem[] = rawRoadmap
      .map((r, idx) => {
        if (!r || typeof r !== 'object') return null;
        const item = r as Record<string, unknown>;
        return {
          sesiKe: Number(item.sesi_ke ?? idx + 1) || idx + 1,
          judul: String(item.judul ?? `Sesi ${idx + 1}`).trim(),
          ringkasan: String(item.ringkasan ?? '').trim()
        };
      })
      .filter((x): x is ModuleRoadmapItem => Boolean(x));

    const rawQuiz = Array.isArray(parsed.kuis) ? parsed.kuis : [];
    const quiz: ModuleQuizItem[] = rawQuiz
      .map((q, idx) => {
        if (!q || typeof q !== 'object') return null;
        const item = q as Record<string, unknown>;
        const pertanyaan = String(item.pertanyaan ?? '').trim();
        const jawaban = String(item.jawaban ?? '').trim();
        return pertanyaan
          ? { id: String(item.id ?? `k${idx + 1}`), pertanyaan, jawaban }
          : null;
      })
      .filter((x): x is ModuleQuizItem => Boolean(x));

    const sessionNumber = Number(sesiObj.nomor ?? 1) || 1;
    const moduleTitle = String(sesiObj.judul ?? `Sesi ${sessionNumber}`).trim();
    const durationMinutes = Number(sesiObj.durasi_menit ?? 25) || 25;
    const prerequisites = Array.isArray(sesiObj.prasyarat)
      ? sesiObj.prasyarat.map((p) => String(p).trim()).filter(Boolean)
      : [];
    const searchKeywords = Array.isArray(parsed.referensi_pencarian)
      ? parsed.referensi_pencarian.map((r) => String(r).trim()).filter(Boolean)
      : [];

    return {
      ok: true,
      curriculumTitle: String(parsed.judul_kurikulum ?? moduleTitle).trim(),
      depthLevel: String(parsed.target_kedalaman ?? 'Umum').trim(),
      roadmap,
      module: {
        sessionNumber,
        title: moduleTitle,
        durationMinutes,
        prerequisites,
        sections,
        searchKeywords,
        quiz,
        completed: false,
        importedAt: now.toISOString()
      }
    };
  } catch {
    return {
      ok: false,
      error:
        'Format JSON modul tidak valid. Pastikan menyalin seluruh blok ===WELLBEING_MODULE_START=== ... ===WELLBEING_MODULE_END===.'
    };
  }
}

/**
 * Generator Prompt Deterministik untuk melanjutkan ke Sesi Berikutnya (Sesi 2, 3, dst.)
 * tanpa mengulang materi dari nol.
 */
export function buildNextSessionPrompt(params: {
  track: SavedCurriculumTrack;
  targetSessionNumber: number;
}): string {
  const { track, targetSessionNumber } = params;
  const targetMeta = track.roadmap.find((r) => r.sesiKe === targetSessionNumber);
  const completedTitles = track.modules.map((m) => `Sesi ${m.sessionNumber}: ${m.title}`);

  const contextPayload = {
    tahap: '3_lanjut_sesi_berikutnya',
    judul_kurikulum: track.title,
    target_kedalaman: track.depthLevel,
    roadmap_lengkap: track.roadmap,
    sesi_yang_sudah_dibuat: completedTitles,
    sesi_yang_diminta_sekarang: {
      nomor: targetSessionNumber,
      judul_target: targetMeta?.judul ?? `Sesi ${targetSessionNumber}`,
      ringkasan_target: targetMeta?.ringkasan ?? 'Lanjutan materi sesuai roadmap'
    }
  };

  const prePrompt = `Anda adalah Instructional Designer & Tutor Ahli yang melanjutkan kurikulum belajar mandiri.
Berikut konteks kurikulum, sesi yang sudah diselesaikan, dan target sesi berikutnya dalam format JSON:`;

  const postPrompt = `INSTRUKSI KETAT FORMAT OUTPUT:
1. Lanjutkan langsung materi **Sesi ${targetSessionNumber}** tanpa mengulang isi sesi sebelumnya (cukup hubungkan singkat dengan prasyarat dari sesi sebelumnya).
2. DILARANG menulis teks pengantar atau penutup di luar blok JSON.
3. Dalam \`isi_markdown\`, gunakan Markdown rapi. Jika materi melibatkan matematika, gunakan LaTeX (\`$...$\` inline atau \`$$...$$\` display); jika melibatkan coding, gunakan blok kode berlabel bahasa (\`\`\`python ... \`\`\`). Untuk baris baru di dalam string JSON gunakan \`\\n\`, dan untuk perintah LaTeX gunakan backslash ganda (\`\\\\frac\`, \`\\\\times\`, \`\\\\theta\`).
4. Kembalikan **HANYA 1 blok kode JSON valid** (\`\`\`json ... \`\`\`) dengan struktur persis seperti berikut:

\`\`\`json
{
  "format": "wellbeing_module_v1",
  "judul_kurikulum": "${track.title}",
  "target_kedalaman": "${track.depthLevel}",
  "roadmap": ${JSON.stringify(track.roadmap)},
  "sesi": {
    "nomor": ${targetSessionNumber},
    "judul": "${targetMeta?.judul ?? `Sesi ${targetSessionNumber}`}",
    "durasi_menit": 25,
    "prasyarat": ["Ringkasan singkat dari sesi sebelumnya"]
  },
  "bagian_materi": [
    { "judul": "1. Tujuan Belajar", "isi_markdown": "..." },
    { "judul": "2. Analogi & Jembatan Konsep", "isi_markdown": "..." },
    { "judul": "3. Konsep Inti Sesi ${targetSessionNumber}", "isi_markdown": "..." },
    { "judul": "4. Contoh Penerapan Nyata", "isi_markdown": "..." },
    { "judul": "5. Jebakan & Miskonsepsi Umum", "isi_markdown": "..." }
  ],
  "referensi_pencarian": ["Kata kunci pencarian terpercaya"],
  "kuis": [
    { "id": "k1", "pertanyaan": "Pertanyaan cek pemahaman?", "jawaban": "Kunci jawaban & penjelasan." }
  ]
}
\`\`\``;

  return `${prePrompt}\n\n\`\`\`json\n${JSON.stringify(contextPayload, null, 2)}\n\`\`\`\n\n${postPrompt}`;
}
