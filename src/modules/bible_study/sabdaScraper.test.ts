import { describe, expect, it } from 'vitest';
import {
  computeBibleDebtAndPoints,
  DEFAULT_BIBLE_CATEGORIES,
  markChapterOrPericopeRead,
  saveDevotionOffline,
  setChapterAllVersesRead,
  toggleDevotionParagraphRead,
  toggleVerseRead,
  updateBibleReadingPlan
} from './bibleService';
import { parseSabdaDevotionHtml, parseSabdaPassageHtml } from './sabdaScraper';
import type { BibleStudyState } from './types';

describe('sabdaScraper & checklist', () => {
  it('mem-parsing ayat dan judul perikop dari HTML SABDA', () => {
    const sampleHtml = `
      <html><head><title>Luk 1:1-80 (TB) - Tampilan Daftar Ayat - Alkitab SABDA</title></head>
      <body>
        <div class="paragraphtitle">Pendahuluan</div>
        <a name="1" href="verse.php?book=Luk&chapter=1&verse=1"><span class="vref">1:1</span></a> Teofilus<sup><a href="#">a</a></sup> yang mulia,
        <a name="2" href="verse.php?book=Luk&chapter=1&verse=2"><span class="vref">1:2</span></a> seperti yang disampaikan kepada kita.
      </body></html>
    `;
    const parsed = parseSabdaPassageHtml(sampleHtml, 'https://alkitab.sabda.org/passage.php?passage=Luk+1');
    expect(parsed.passageTitle).toBe('Luk 1:1-80 (TB)');
    expect(parsed.verses).toHaveLength(2);
    expect(parsed.verses[0].heading).toBe('Pendahuluan');
    expect(parsed.verses[0].verse).toBe(1);
    expect(parsed.verses[0].text).toBe('Teofilus yang mulia,');
    expect(parsed.verses[1].verse).toBe(2);
  });

  it('membersihkan teks navigasi, script, dan tautan .php di akhir pasal SABDA', () => {
    const noisyHtml = `
      <html><head><title>Yoh 3:16 - Tampilan Daftar Ayat</title></head>
      <body>
        <a name="16" href="verse.php?book=Yoh&chapter=3&verse=16"><span class="vref">3:16</span></a> Karena begitu besar kasih Allah akan dunia ini.
        <br><a href="passage.php?passage=Yoh+4">Pasal Berikutnya &raquo;</a>
        <a href="bible.php?book=Yoh&chapter=3">Konteks</a>
        <script>var x = "passage.php?a=1";</script>
        <div class="footer">https://alkitab.sabda.org/passage.php?x=1</div>
      </body></html>
    `;
    const parsed = parseSabdaPassageHtml(noisyHtml);
    expect(parsed.verses).toHaveLength(1);
    expect(parsed.verses[0].text).toBe('Karena begitu besar kasih Allah akan dunia ini.');
    expect(parsed.verses[0].text).not.toContain('.php');
    expect(parsed.verses[0].text).not.toContain('Pasal Berikutnya');
    expect(parsed.verses[0].text).not.toContain('var x');
  });

  it('mem-parsing renungan harian e-Santapan Harian SABDA', () => {
    const sampleHtml = `
      <article>
        <aside class="w">
          <span class="wn"><b>Senin, 28 Desember 2026</b></span>
          <h1><a href="https://alkitab.sabda.org/?Yesaya 10:20-34"><center>Yesaya 10:20-34</center></a>Dapat Diandalkan</h1>
        </aside>
        <aside class="w">
          <P>Paragraf pertama tentang pengharapan di tengah kabut.</P>
          <P>Paragraf kedua tentang kesetiaan Allah.</P>
          <p>Alamat Kontak: Redaksi SABDA</p>
        </aside>
      </article>
    `;
    const parsed = parseSabdaDevotionHtml(sampleHtml, 'https://sabda.org/publikasi/e-sh/2026/12/28');
    expect(parsed.dateLabel).toBe('Senin, 28 Desember 2026');
    expect(parsed.passageRef).toBe('Yesaya 10:20-34');
    expect(parsed.title).toBe('Dapat Diandalkan');
    expect(parsed.paragraphs).toHaveLength(2);
    expect(parsed.paragraphs[0]).toContain('pengharapan');
  });

  it('mencatat checkbox baca per ayat dan per paragraf renungan', () => {
    let state: BibleStudyState = {
      categories: [...DEFAULT_BIBLE_CATEGORIES],
      entries: []
    };

    state = toggleVerseRead(state, 'luk', 1, 1);
    state = toggleVerseRead(state, 'luk', 1, 2);
    expect(state.readVersesByChapter?.['luk:1']).toEqual([1, 2]);

    state = setChapterAllVersesRead(state, 'luk', 1, [1, 2, 3, 4], true);
    expect(state.readVersesByChapter?.['luk:1']).toEqual([1, 2, 3, 4]);

    state = toggleDevotionParagraphRead(state, '2026-12-28', 0, 2, {
      passageRef: 'Yesaya 10:20-34',
      title: 'Dapat Diandalkan'
    });
    expect(state.devotionLogs?.[0].completed).toBe(false);

    state = toggleDevotionParagraphRead(state, '2026-12-28', 1, 2, {
      passageRef: 'Yesaya 10:20-34',
      title: 'Dapat Diandalkan'
    });
    expect(state.devotionLogs?.[0].completed).toBe(true);
  });

  it('menghitung hutang baca dan point (kelebihan setelah hutang lunas) serta simpan renungan manual', () => {
    let state: BibleStudyState = {
      categories: [...DEFAULT_BIBLE_CATEGORIES],
      entries: []
    };

    // Aktifkan target 1 pasal/hari mulai 2026-12-26, cek pada 2026-12-28 (3 hari = 3 pasal)
    const day26 = new Date(2026, 11, 26, 9, 0, 0);
    const day28 = new Date(2026, 11, 28, 9, 0, 0);
    state = updateBibleReadingPlan(
      state,
      { enabled: true, dailyTime: '07:00', unit: 'chapter', dailyTargetCount: 1, startDate: '2026-12-26' },
      day26
    );

    // 26 Des tidak baca (hutang 1); 28 Des baca 3 pasal (kelebihan 2, tapi hutang tidak berkurang!)
    state = markChapterOrPericopeRead(state, { bookId: 'lukas', chapter: 1, checked: true, date: '2026-12-28' }, day28);
    state = markChapterOrPericopeRead(state, { bookId: 'lukas', chapter: 2, checked: true, date: '2026-12-28' }, day28);
    state = markChapterOrPericopeRead(state, { bookId: 'lukas', chapter: 3, checked: true, date: '2026-12-28' }, day28);

    const res = computeBibleDebtAndPoints(state, day28);
    expect(res.todayReadCount).toBe(3);
    expect(res.debt).toBe(2); // 26 Des (1) + 27 Des (1) = 2 hutang
    expect(res.points).toBe(0); // Point 0 karena masih ada hutang

    // Jika mulai hari ini (28 Des) tanpa hutang -> kelebihan 2 pasal langsung jadi 2 Point
    state = updateBibleReadingPlan(state, { startDate: '2026-12-28' }, day28);
    const resNoDebt = computeBibleDebtAndPoints(state, day28);
    expect(resNoDebt.debt).toBe(0);
    expect(resNoDebt.points).toBe(2);

    // Simpan renungan offline secara manual
    state = saveDevotionOffline(state, '2026-12-28', {
      passageRef: 'Yesaya 10:20-34',
      title: 'Dapat Diandalkan',
      paragraphs: ['Paragraf 1', 'Paragraf 2'],
      reflection: 'Percaya kepada Tuhan.'
    }, day28);
    expect(state.devotionLogs?.[0].savedParagraphs).toEqual(['Paragraf 1', 'Paragraf 2']);
  });
});
