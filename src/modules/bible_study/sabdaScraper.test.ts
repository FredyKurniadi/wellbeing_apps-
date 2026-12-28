import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BIBLE_CATEGORIES,
  setChapterAllVersesRead,
  toggleDevotionParagraphRead,
  toggleVerseRead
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
});
