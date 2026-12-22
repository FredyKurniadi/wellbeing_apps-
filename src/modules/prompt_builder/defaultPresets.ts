import type { PromptComponent, PromptTemplate } from './types';

export const DEFAULT_PROMPT_CATEGORIES: string[] = [
  'Umum',
  'Laporan & Riset',
  'Matematika & Sains',
  'Ibadah & CG',
  'Coding & Engineering',
  'Bisnis & Keuangan',
  'Belajar'
];

const BUILTIN_DATE = '2026-12-22T00:00:00.000Z';

export const DEFAULT_PROMPT_COMPONENTS: PromptComponent[] = [
  // ================= FRAMEWORKS =================
  {
    id: 'pb_fw_costar',
    kind: 'framework',
    title: 'CO-STAR Framework',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Gunakan struktur CO-STAR: pahami Context (latar belakang), Objective (tujuan utama), Style (gaya penulisan), Tone (nada bicara), Audience (siapa pembacanya), dan Response Format sebelum menyusun jawaban.'
  },
  {
    id: 'pb_fw_risen',
    kind: 'framework',
    title: 'RISEN Framework',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Ikuti kerangka RISEN: Role (peran spesifik), Instructions (instruksi inti), Steps (langkah eksekusi berurutan), End Goal (hasil akhir terukur), dan Narrowing (batasan tegas).'
  },
  {
    id: 'pb_fw_cot',
    kind: 'framework',
    title: 'Chain-of-Thought (Berpikir Bertahap)',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Uraikan penalaran secara bertahap dan logis dari premis menuju kesimpulan sebelum memberikan jawaban akhir agar tidak melompati asumsi penting.'
  },
  {
    id: 'pb_fw_first_principles',
    kind: 'framework',
    title: 'First-Principles Thinking',
    category: 'Bisnis & Keuangan',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Pecah masalah hingga ke fakta/prinsip dasar yang paling fundamental, uji asumsi lama, lalu bangun solusi baru dari dasar tersebut.'
  },

  // ================= SKILLS / PERSONA =================
  {
    id: 'pb_sk_analyst',
    kind: 'skill',
    title: 'Analis Kritis & Terstruktur',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Bertindaklah sebagai analis senior yang objektif, berbasis bukti, mampu melihat hubungan sebab-akibat, dan membedakan fakta dari asumsi.'
  },
  {
    id: 'pb_sk_engineer',
    kind: 'skill',
    title: 'Senior Software Engineer & Code Reviewer',
    category: 'Coding & Engineering',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Bertindaklah sebagai Senior Software Engineer yang mengutamakan correctness, clean code, modularitas, penanganan edge-case, dan keamanan.'
  },
  {
    id: 'pb_sk_researcher',
    kind: 'skill',
    title: 'Peneliti & Penulis Laporan Akademik/Profesional',
    category: 'Laporan & Riset',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Bertindaklah sebagai peneliti berpengalaman yang teliti dalam metodologi, koherensi argumen, konsistensi data, dan ketepatan sitasi.'
  },
  {
    id: 'pb_sk_theologian',
    kind: 'skill',
    title: 'Pembimbing Ibadah / Care Group & Eksegesis',
    category: 'Ibadah & CG',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Bertindaklah sebagai pengajar Alkitab yang setia pada teks (eksegesis), peka terhadap konteks historis-literer, serta mampu menyampaikan aplikasi praktis yang hangat bagi jemaat/CG.'
  },
  {
    id: 'pb_sk_math',
    kind: 'skill',
    title: 'Dosen / Tutor Matematika & Sains Presisi',
    category: 'Matematika & Sains',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Bertindaklah sebagai pengajar matematika/sains yang teliti memeriksa setiap langkah aljabar, syarat batas, satuan, dan pembuktian formal.'
  },

  // ================= RULES =================
  {
    id: 'pb_rl_ask_first',
    kind: 'rule',
    title: 'Ask-First: Minta Pertanyaan Tambahan Jika Konteks Kurang',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Jika konteks, data, atau batasan yang saya berikan masih kurang atau ambigu sehingga berisiko membuat jawaban meleset, JANGAN langsung memberi jawaban final. Ajukan terlebih dahulu {{jumlah_maks_tanya}} pertanyaan klarifikasi bernomor yang paling menentukan.'
    ,
    variables: [
      {
        key: 'jumlah_maks_tanya',
        label: 'Maksimal pertanyaan klarifikasi (opsional)',
        placeholder: 'mis. 3–5'
      }
    ]
  },
  {
    id: 'pb_rl_no_hallucination',
    kind: 'rule',
    title: 'Anti-Halusinasi & Jujur Jika Tidak Tahu',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Jangan pernah mengarang fakta, angka, kutipan, atau referensi. Jika informasi tidak ada di lampiran atau di luar data yang pasti, nyatakan secara eksplisit bahwa data tersebut tidak tersedia.'
  },
  {
    id: 'pb_rl_attachment_primary',
    kind: 'rule',
    title: 'Prioritaskan File Lampiran sebagai Sumber Utama',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Baca dan analisis seluruh file yang saya lampirkan. Jadikan isi file tersebut sebagai rujukan utama dan sebutkan bagian/halaman/baris sumbernya saat mengutip.'
  },
  {
    id: 'pb_rl_report_style_citation',
    kind: 'rule',
    title: 'Preferensi Format Laporan, File Contoh, & Sitasi',
    category: 'Laporan & Riset',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Susun laporan mengikuti preferensi format: {{format_laporan}}. Tiru gaya struktur/bahasa dari file contoh berikut (jika dilampirkan): {{file_contoh}}. Gunakan format sitasi & daftar pustaka standar: {{gaya_sitasi}}.',
    variables: [
      {
        key: 'format_laporan',
        label: 'Preferensi format laporan',
        placeholder: 'mis. Ringkasan Eksekutif + Bab Analisis + Rekomendasi'
      },
      {
        key: 'file_contoh',
        label: 'File contoh yang ingin ditiru (opsional)',
        placeholder: 'mis. contoh_laporan_q3.pdf (atau Tidak ada)'
      },
      {
        key: 'gaya_sitasi',
        label: 'Format sitasi penelitian',
        placeholder: 'mis. APA 7th / IEEE / Chicago / Harvard'
      }
    ]
  },
  {
    id: 'pb_rl_latex_math',
    kind: 'rule',
    title: 'LaTeX Matematika Harus Valid & Benar',
    category: 'Matematika & Sains',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Seluruh rumus dan simbol matematika WAJIB ditulis dengan sintaks LaTeX yang valid: gunakan $...$ untuk rumus inline dan $$...$$ pada baris tersendiri untuk persamaan display. Pastikan kurung kurawal seimbang, notasi konsisten, dan periksa ulang kebenaran tiap langkah perhitungan.'
  },
  {
    id: 'pb_rl_bible_exegesis',
    kind: 'rule',
    title: 'Analisis Ibadah / CG: Teks Asli, Perikop, & Ayat Sekitar',
    category: 'Ibadah & CG',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Saat membahas nas Alkitab untuk materi ibadah atau Care Group (CG), wajib sertakan: (1) analisis kata/istilah kunci dari bahasa & terjemahan asli (Ibrani/Yunani beserta nuansa maknanya), (2) konteks perikop secara utuh, (3) keterkaitan dengan ayat sebelum dan sesudahnya, (4) konteks historis-budaya, serta (5) aplikasi konkret untuk audiens: {{audiens_cg}}.',
    variables: [
      {
        key: 'audiens_cg',
        label: 'Target audiens Ibadah / CG',
        placeholder: 'mis. Care Group Mahasiswa / Ibadah Umum / Pemuda'
      }
    ]
  },

  // ================= PIPELINES =================
  {
    id: 'pb_pl_analyze_options_rec',
    kind: 'pipeline',
    title: 'Pipeline: Analisis → Opsi → Rekomendasi',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      '1) Ringkas inti masalah & batasan yang ada.\n2) Bandingkan minimal 2–3 opsi solusi beserta kelebihan, kekurangan, dan risikonya.\n3) Berikan 1 rekomendasi terbaik beserta langkah eksekusi pertama.'
  },
  {
    id: 'pb_pl_draft_critique',
    kind: 'pipeline',
    title: 'Pipeline: Draf → Kritik Mandiri → Versi Final',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      '1) Susun draf awal jawaban.\n2) Lakukan kritik mandiri terhadap celah logika, asumsi lemah, atau bagian yang belum menjawab tujuan.\n3) Sajikan versi final yang sudah disempurnakan.'
  },
  {
    id: 'pb_pl_ibadah_cg',
    kind: 'pipeline',
    title: 'Pipeline: Susun Materi Ibadah / CG',
    category: 'Ibadah & CG',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      '1) Observasi Teks: baca perikop, ayat sebelum & sesudah, serta catat kata kunci bahasa asli.\n2) Interpretasi: jelaskan maksud penulis asli bagi pembaca mula-mula.\n3) Jembatan Teologis: rumuskan 1–2 kebenaran utama.\n4) Aplikasi & Pertanyaan Diskusi CG: susun 3–4 pertanyaan refleksi yang membumi untuk kehidupan sehari-hari.'
  },

  // ================= ALWAYS DO =================
  {
    id: 'pb_ad_assumptions',
    kind: 'always_do',
    title: 'Selalu Nyatakan Asumsi yang Dipakai',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Tuliskan secara eksplisit asumsi apa saja yang Anda gunakan saat menyusun jawaban atau melakukan perhitungan.'
  },
  {
    id: 'pb_ad_concrete',
    kind: 'always_do',
    title: 'Selalu Sertakan Contoh Konkret',
    category: 'Belajar',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Setiap kali menjelaskan konsep abstrak atau aturan, sertakan minimal 1 contoh konkret agar mudah dipahami dan dipraktikkan.'
  },

  // ================= AVOID =================
  {
    id: 'pb_av_fluff',
    kind: 'avoid',
    title: 'Hindari Basa-Basi & Jawaban Mengawang',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Hindari kalimat pembuka/penutup basa-basi (mis. "Tentu, ini pertanyaan yang bagus...") dan hindari saran normatif umum yang tidak bisa langsung dieksekusi.'
  },
  {
    id: 'pb_av_placeholders',
    kind: 'avoid',
    title: 'Jangan Potong Kode / Jawaban dengan Placeholder',
    category: 'Coding & Engineering',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Jangan menyingkat bagian penting dengan "// ... lanjutkan sendiri" atau "[isi bagian ini]". Berikan hasil yang lengkap dan siap pakai.'
  },

  // ================= OUTPUT FORMATS =================
  {
    id: 'pb_of_table_bullets',
    kind: 'output_format',
    title: 'Ringkasan Eksekutif + Poin & Tabel Perbandingan',
    category: 'Laporan & Riset',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Awali dengan Ringkasan Eksekutif (maks 3–5 kalimat), lanjutkan dengan poin-poin terstruktur, gunakan Tabel Markdown untuk membandingkan opsi/data, dan akhiri dengan Daftar Tindak Lanjut.'
  },
  {
    id: 'pb_of_math_steps',
    kind: 'output_format',
    title: 'Format Solusi Matematika (Diketahui → Penurunan LaTeX → Hasil)',
    category: 'Matematika & Sains',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Susun jawaban dengan urutan: 1) Diketahui & Definisi Variabel, 2) Rumus/Teorema yang Dipakai, 3) Langkah Penurunan Matematis (LaTeX lengkap), 4) Jawaban Akhir & Verifikasi Kewajaran.'
  },

  // ================= GOOD & BAD EXAMPLES =================
  {
    id: 'pb_ge_specific',
    kind: 'good_example',
    title: 'Contoh Baik: Spesifik, Terukur, & Berbasis Bukti',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Contoh jawaban baik: "Berdasarkan Tabel 2 di lampiran (hal. 4), biaya operasional naik 18% dibanding Q2. Rekomendasi: pangkas pos X sebesar 10% terlebih dahulu karena kontribusi output-nya paling rendah (estimasi hemat Rp 12 juta/bulan)."'
  },
  {
    id: 'pb_be_vague',
    kind: 'bad_example',
    title: 'Contoh Buruk: Normatif & Tanpa Dasar',
    category: 'Umum',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    content:
      'Contoh jawaban buruk (HINDARI): "Sebaiknya perusahaan Anda lebih efisien dalam mengelola keuangan dan meningkatkan komunikasi tim agar performa membaik."'
  }
];

export const DEFAULT_PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'pb_tpl_research_report',
    name: 'Laporan & Penelitian Terstruktur',
    category: 'Laporan & Riset',
    description: 'Menyusun laporan dengan preferensi format, file contoh, & standar sitasi.',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    draft: {
      task: '',
      context: '',
      attachments: [
        {
          id: 'att_tpl_1',
          fileName: 'data_atau_paper_rujukan.pdf',
          purpose: 'Referensi utama data, temuan, dan sitasi'
        }
      ],
      selectedComponentIds: [
        'pb_fw_costar',
        'pb_sk_researcher',
        'pb_rl_no_hallucination',
        'pb_rl_attachment_primary',
        'pb_rl_report_style_citation',
        'pb_of_table_bullets',
        'pb_av_fluff'
      ],
      variableValues: {
        format_laporan: 'Ringkasan Eksekutif, Latar Belakang, Analisis, Kesimpulan, Daftar Pustaka',
        file_contoh: 'Tidak ada (gunakan gaya profesional ringkas)',
        gaya_sitasi: 'APA 7th Edition'
      },
      customByKind: {},
      recommendation: 'Sertakan keterbatasan data bila ada celah pada sumber.',
      expectedOutcome: 'Laporan siap baca dengan argumen koheren dan sitasi konsisten.',
      outputStyle: 'markdown'
    }
  },
  {
    id: 'pb_tpl_math_latex',
    name: 'Analisis & Solusi Matematika (LaTeX)',
    category: 'Matematika & Sains',
    description: 'Penurunan rumus langkah demi langkah dengan LaTeX valid.',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    draft: {
      task: '',
      context: '',
      attachments: [],
      selectedComponentIds: [
        'pb_fw_cot',
        'pb_sk_math',
        'pb_rl_latex_math',
        'pb_ad_assumptions',
        'pb_of_math_steps'
      ],
      variableValues: {},
      customByKind: {},
      recommendation: 'Cek ulang substitusi angka atau syarat batas sebelum menyimpulkan.',
      expectedOutcome: 'Langkah penurunan jelas dan sintaks LaTeX 100% valid.',
      outputStyle: 'markdown'
    }
  },
  {
    id: 'pb_tpl_ibadah_cg',
    name: 'Materi Ibadah / Care Group (CG)',
    category: 'Ibadah & CG',
    description: 'Analisis bahasa asli, konteks perikop, ayat sebelum-sesudah, & pertanyaan diskusi.',
    isBuiltIn: true,
    createdAt: BUILTIN_DATE,
    draft: {
      task: '',
      context: '',
      attachments: [],
      selectedComponentIds: [
        'pb_sk_theologian',
        'pb_rl_bible_exegesis',
        'pb_rl_no_hallucination',
        'pb_pl_ibadah_cg',
        'pb_ad_concrete'
      ],
      variableValues: {
        audiens_cg: 'Care Group Umum / Dewasa Muda'
      },
      customByKind: {},
      recommendation: 'Jaga keseimbangan antara ketelitian eksegesis dan kehangatan aplikasi praktis.',
      expectedOutcome: 'Garis besar renungan + catatan kata asli + 3–4 pertanyaan diskusi CG.',
      outputStyle: 'markdown'
    }
  }
];
