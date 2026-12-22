import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  addPromptComponent,
  assemblePrompt,
  buildComponentGeneratorPrompt,
  createEmptyDraft,
  deletePromptComponent,
  exportPromptBundle,
  importPromptBundle,
  loadPromptBuilderState,
  recordPromptHistory,
  savePromptTemplate,
  updatePromptComponent
} from './promptBuilderService';

describe('promptBuilderService', () => {
  const now = new Date('2026-12-22T12:00:00.000Z');

  it('memuat preset bawaan (Laporan, Matematika LaTeX, Ibadah/CG, Ask-First)', () => {
    const storage = new MemoryStorageAdapter();
    const state = loadPromptBuilderState(storage);

    expect(state.components.length).toBeGreaterThanOrEqual(15);
    expect(state.templates.length).toBeGreaterThanOrEqual(3);
    expect(state.components.some((c) => c.id === 'pb_rl_ask_first')).toBe(true);
    expect(state.components.some((c) => c.id === 'pb_rl_latex_math')).toBe(true);
    expect(state.components.some((c) => c.id === 'pb_rl_bible_exegesis')).toBe(true);
    expect(state.components.some((c) => c.id === 'pb_rl_report_style_citation')).toBe(true);
  });

  it('merakit prompt dengan multi-pilih komponen, lampiran file, dan variabel dinamis', () => {
    const storage = new MemoryStorageAdapter();
    const state = loadPromptBuilderState(storage);

    const draft = createEmptyDraft();
    draft.task = 'Susun laporan analisis dampak inflasi.';
    draft.attachments = [
      { id: 'att_1', fileName: 'data_bps.pdf', purpose: 'Sumber angka inflasi 2025' }
    ];
    draft.selectedComponentIds = [
      'pb_fw_costar',
      'pb_fw_cot',
      'pb_rl_report_style_citation',
      'pb_rl_latex_math'
    ];
    draft.variableValues = {
      format_laporan: 'Eksekutif 3 halaman',
      file_contoh: 'contoh_q2.pdf',
      gaya_sitasi: 'APA 7th'
    };

    const res = assemblePrompt(draft, state.components);
    expect(res.activeVariables.map((v) => v.key)).toEqual([
      'format_laporan',
      'file_contoh',
      'gaya_sitasi'
    ]);
    expect(res.prompt).toContain('CO-STAR Framework');
    expect(res.prompt).toContain('Chain-of-Thought');
    expect(res.prompt).toContain('Eksekutif 3 halaman');
    expect(res.prompt).toContain('APA 7th');
    expect(res.prompt).toContain('data_bps.pdf');
    expect(res.prompt).toContain('Sumber angka inflasi 2025');
    expect(res.prompt).toContain('LaTeX');

    draft.outputStyle = 'xml';
    const xmlRes = assemblePrompt(draft, state.components);
    expect(xmlRes.prompt).toContain('<framework>');
    expect(xmlRes.prompt).toContain('<attachments>');
    expect(xmlRes.prompt).toContain('<task>');
  });

  it('mendukung tambah, edit, hapus, simpan template, dan riwayat prompt', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadPromptBuilderState(storage);

    const added = addPromptComponent(
      state,
      {
        kind: 'rule',
        title: 'Rule Audit Kode',
        category: 'Coding & Engineering',
        content: 'Cek null safety untuk {{bahasa}}.',
        variables: [{ key: 'bahasa', label: 'Bahasa Pemrograman' }]
      },
      now
    );
    expect(added.ok).toBe(true);
    state = added.state;

    const updated = updatePromptComponent(state, added.component!.id, {
      title: 'Rule Audit Kode Ketat'
    });
    expect(updated.ok).toBe(true);
    state = updated.state;
    expect(state.components[0].title).toBe('Rule Audit Kode Ketat');

    const draft = createEmptyDraft();
    draft.task = 'Review modul baru';
    const tplRes = savePromptTemplate(
      state,
      { name: 'Template Review', category: 'Coding & Engineering', draft },
      now
    );
    expect(tplRes.ok).toBe(true);
    state = tplRes.state;

    state = recordPromptHistory(state, draft, 'Prompt hasil', now);
    expect(state.history).toHaveLength(1);

    state = deletePromptComponent(state, added.component!.id);
    expect(state.components.some((c) => c.id === added.component!.id)).toBe(false);
  });

  it('mendukung share bundle dan import dari teman atau AI generator tanpa duplikasi', () => {
    const storage = new MemoryStorageAdapter();
    const stateA = loadPromptBuilderState(storage);
    const customRes = addPromptComponent(
      stateA,
      {
        kind: 'pipeline',
        title: 'Pipeline Audit Khusus',
        category: 'Bisnis & Keuangan',
        content: '1. Cek kas\n2. Cek piutang'
      },
      now
    );
    const bundle = exportPromptBundle([customRes.component!]);
    expect(bundle).toContain('===WELLBEING_PROMPT_SHARE_START===');

    const stateB = loadPromptBuilderState(new MemoryStorageAdapter());
    const imported = importPromptBundle(stateB, bundle, now);
    expect(imported.ok).toBe(true);
    expect(imported.importedComponents).toBe(1);

    // Import ulang item yang sama tidak menduplikasi
    const dup = importPromptBundle(imported.state, bundle, now);
    expect(dup.ok).toBe(false);

    const genPrompt = buildComponentGeneratorPrompt({
      kind: 'rule',
      category: 'Laporan & Riset',
      goal: 'Cek validitas tabel statistik',
      askClarifyingFirst: true,
      extraFieldsHint: 'tingkat signifikansi'
    });
    expect(genPrompt).toContain('pertanyaan klarifikasi');
    expect(genPrompt).toContain('wellbeing_prompt_bundle_v1');
  });
});
