import type { BibleBookMeta } from './types';

export type ReaderExperience = 'new' | 'occasional' | 'regular';
export type ReadingGoal = 'know_jesus' | 'daily_wisdom' | 'big_picture' | 'church_life';

export interface BibleGuideInput {
  experience: ReaderExperience;
  goal: ReadingGoal;
}

export interface BibleGuideStep {
  bookId: string;
  bookName: string;
  suggestedStartChapter: number;
  reason: string;
}

export interface BibleGuideRecommendation {
  title: string;
  overview: string;
  steps: BibleGuideStep[];
  tips: string[];
}

/**
 * Menghasilkan panduan baca Alkitab secara deterministik (berbasis aturan tetap)
 * sesuai pengalaman pembaca dan tujuan pembacaan.
 */
export function getDeterministicBibleGuide(
  input: BibleGuideInput
): BibleGuideRecommendation {
  if (input.experience === 'new') {
    if (input.goal === 'daily_wisdom') {
      return {
        title: 'Rute Pemula: Injil & Hikmat Praktis',
        overview:
          'Mulai dari kisah hidup Yesus agar memahami inti iman Kristen, lalu padukan dengan kitab hikmat harian.',
        steps: [
          {
            bookId: 'lukas',
            bookName: 'Lukas',
            suggestedStartChapter: 1,
            reason:
              'Ditulis secara runtut dan historis oleh seorang tabib untuk pembaca umum (Teofilus), mudah diikuti dari awal hingga akhir.'
          },
          {
            bookId: 'amsal',
            bookName: 'Amsal',
            suggestedStartChapter: 1,
            reason:
              'Berisi 31 pasal hikmat praktis sehari-hari; sangat cocok dibaca 1 pasal per hari.'
          },
          {
            bookId: 'yakobus',
            bookName: 'Yakobus',
            suggestedStartChapter: 1,
            reason:
              'Surat singkat (5 pasal) yang sangat praktis tentang bagaimana iman diwujudkan dalam tindakan.'
          }
        ],
        tips: [
          'Tidak perlu langsung membaca dari Kejadian jika baru pertama kali; mulailah dari Injil Lukas.',
          'Catat 1 ayat yang paling menyentuh dan tulis 1 kalimat penerapannya.'
        ]
      };
    }

    return {
      title: 'Rute Pemula: Mengenal Yesus & Gereja Awal',
      overview:
        'Direkomendasikan bagi pembaca baru agar mendapat fondasi yang utuh dan terstruktur tanpa kewalahan.',
      steps: [
        {
          bookId: 'lukas',
          bookName: 'Lukas',
          suggestedStartChapter: 1,
          reason:
            'Injil Lukas ditulis paling teratur secara kronologis dan menonjolkan sisi kemanusiaan serta kasih Yesus bagi semua orang.'
        },
        {
          bookId: 'kisah_para_rasul',
          bookName: 'Kisah Para Rasul',
          suggestedStartChapter: 1,
          reason:
            'Lanjutan langsung dari Injil Lukas (ditulis penulis yang sama) yang menceritakan lahirnya gereja mula-mula.'
        },
        {
          bookId: 'yohanes',
          bookName: 'Yohanes',
          suggestedStartChapter: 1,
          reason:
            'Memperdalam makna siapa Yesus secara teologis dan hubungan pribadi dengan Tuhan.'
        }
      ],
      tips: [
        'Baca perlahan 1 perikop atau 1 pasal per hari.',
        'Gunakan info Konteks Sejarah & Geografis di tiap kitab untuk memahami latar belakang ceritanya.'
      ]
    };
  }

  if (input.goal === 'big_picture') {
    return {
      title: 'Rute Gambaran Besar Sejarah Penebusan',
      overview:
        'Cocok untuk memahami benang merah cerita Alkitab dari penciptaan hingga penggenapannya.',
      steps: [
        {
          bookId: 'kejadian',
          bookName: 'Kejadian',
          suggestedStartChapter: 1,
          reason:
            'Fondasi seluruh Alkitab: penciptaan, kejatuhan manusia, dan janji perjanjian kepada Abraham.'
        },
        {
          bookId: 'keluaran',
          bookName: 'Keluaran',
          suggestedStartChapter: 1,
          reason:
            'Kisah pembebasan bangsa Israel dari Mesir dan pemberian Hukum Taurat di Sinai.'
        },
        {
          bookId: 'lukas',
          bookName: 'Lukas',
          suggestedStartChapter: 1,
          reason:
            'Penggenapan janji Perjanjian Lama melalui kelahiran, pelayanan, dan kebangkitan Yesus.'
        },
        {
          bookId: 'roma',
          bookName: 'Roma',
          suggestedStartChapter: 1,
          reason:
            'Penjelasan paling sistematis tentang keselamatan, iman, dan rencana Allah bagi seluruh bangsa.'
        }
      ],
      tips: [
        'Perhatikan catatan posisi geografis (Mesir, Sinai, Yerusalem, Roma) agar alur sejarahnya terbayang jelas.'
      ]
    };
  }

  if (input.goal === 'church_life') {
    return {
      title: 'Rute Pertumbuhan Karakter & Komunitas',
      overview:
        'Fokus pada surat-surat rasuli yang membangun kehidupan jemaat, relasi, dan ketekunan.',
      steps: [
        {
          bookId: 'filipi',
          bookName: 'Filipi',
          suggestedStartChapter: 1,
          reason:
            'Surat penuh sukacita yang ditulis Paulus dari penjara tentang kerendahan hati dan keteguhan iman.'
        },
        {
          bookId: 'efesus',
          bookName: 'Efesus',
          suggestedStartChapter: 1,
          reason:
            'Membahas identitas orang percaya di dalam Kristus dan kesatuan dalam tubuh Kristus.'
        },
        {
          bookId: '1_korintus',
          bookName: '1 Korintus',
          suggestedStartChapter: 1,
          reason:
            'Menjawab persoalan nyata dalam jemaat kota pelabuhan yang majemuk, termasuk pasal kasih (pasal 13).'
        }
      ],
      tips: [
        'Cek konteks sejarah kota penerima surat (Filipi, Efesus, Korintus) untuk memahami masalah yang sedang dijawab.'
      ]
    };
  }

  return {
    title: 'Rute Pendalaman: Doa, Pujian, & Pengajaran',
    overview:
      'Memadukan kedalaman doa dan refleksi Mazmur dengan pengajaran inti Perjanjian Baru.',
    steps: [
      {
        bookId: 'mazmur',
        bookName: 'Mazmur',
        suggestedStartChapter: 1,
        reason:
          'Kitab doa dan pujian yang jujur menghadapi berbagai situasi hidup: syukur, takut, hingga pengharapan.'
      },
      {
        bookId: 'matius',
        bookName: 'Matius',
        suggestedStartChapter: 5,
        reason:
          'Memuat Khotbah di Bukit (pasal 5–7) sebagai inti pengajaran etika Kerajaan Allah.'
      },
      {
        bookId: 'galatia',
        bookName: 'Galatia',
        suggestedStartChapter: 1,
        reason:
          'Menegaskan kemerdekaan di dalam Kristus dan buah Roh (pasal 5).'
      }
    ],
    tips: [
      'Anda dapat menautkan link khotbah/renungan (YouTube/IG) di form catatan untuk pendalaman lanjutan.'
    ]
  };
}

/**
 * Membuat prompt tafsir Alkitab deterministik (per perikop atau pasal)
 * mencakup konteks asli, perikop sebelum/sesudah, ayat paralel PL/PB,
 * dan studi kata bahasa asli Ibrani/Aram/Yunani.
 */
export function generateBiblePassageAiPrompt(
  book: BibleBookMeta,
  chapter: number,
  pericopeTitle?: string,
  verseRangeLabel?: string
): string {
  const originalLang =
    book.testament === 'PL' ? 'Ibrani / Aram (Perjanjian Lama)' : 'Yunani Koine (Perjanjian Baru)';
  const targetLabel = pericopeTitle
    ? `${book.name} ${chapter}${verseRangeLabel ? `:${verseRangeLabel}` : ''} — Perikop "${pericopeTitle}"`
    : `${book.name} Pasal ${chapter}`;

  return `Anda adalah pengajar Alkitab & teolog biblika yang setia pada teks dan konteks historis-gramatikal.
Tolong jelaskan secara mendalam namun mudah dipahami mengenai **${targetLabel}**.

[DATA KONTEKS KITAB]
- Kitab: ${book.name} (${book.testament === 'PL' ? 'Perjanjian Lama' : 'Perjanjian Baru'})
- Penulis: ${book.author} | Perkiraan Penulisan: ${book.writtenYear}
- Latar Sejarah: ${book.historicalContext}
- Lokasi Geografis: ${book.geographicalContext}

[STRUKTUR PENJELASAN WAJIB]
Tuliskan penjelasan dalam format Markdown yang rapi dengan 6 bagian berikut:
1. **Makna Utama & Alur Perikop**: Apa pesan inti dari ${targetLabel} dan poin-poin pentingnya?
2. **Konteks Asli (Historis & Budaya)**: Bagaimana situasi penulis, penerima mula-mula, serta kebiasaan budaya yang melatarbelakangi peristiwa/pengajaran di perikop ini?
3. **Konteks Perikop Sebelum & Sesudah**: Bagaimana hubungan ${targetLabel} dengan perikop/pasal sebelum dan sesudahnya dalam kitab ${book.name}?
4. **Konteks Paralel (PL, PB, & Kitab Injil/Surat Lain)**: Sebutkan ayat atau perikop paralel di bagian Alkitab lain yang menggenapi, menjelaskan, atau sejajar dengan tema bagian ini.
5. **Terjemahan Asli & Studi Kata Kunci**: Sebutkan bahwa teks asli ditulis dalam bahasa **${originalLang}**. Pilih 3–5 kata/istilah kunci penting di perikop ini, tuliskan kata aslinya + transliterasi, arti leksikalnya, dan bagaimana nuansa terjemahannya membantu memahami teks lebih tepat.
6. **Penerapan Praktis**: 2–3 poin refleksi nyata untuk hidup orang percaya hari ini.`;
}
