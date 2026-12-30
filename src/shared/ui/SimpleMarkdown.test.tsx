import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SimpleMarkdown } from './SimpleMarkdown';

describe('SimpleMarkdown', () => {
  it('tidak mengalami infinite loop pada karakter markdown tepi (# tanpa spasi, | bukan tabel, >, ---)', () => {
    const tricky = [
      '#',
      '#JudulTanpaSpasi',
      '| Kolom A | Kolom B |',
      '>',
      '>QuoteTanpaSpasi',
      '---',
      '$$x^2 + y^2',
      '```ts\nconst a = 1;'
    ].join('\n');

    const html = renderToStaticMarkup(<SimpleMarkdown content={tricky} />);
    expect(html).toContain('Kolom A');
    expect(html).toContain('const a = 1;');
  });

  it('merender details/summary, anchor, tautan lompat, dan gambar dengan resolveImageSrc', () => {
    const md = [
      '<a id="bagian-1"></a>',
      'Lihat [Bagian 1](#bagian-1)',
      '<details>',
      '<summary>Kunci Jawaban</summary>',
      'Nilai akhir adalah $9$.',
      '</details>',
      '![Grafik Fungsi](kelas_10/assets/exp.png)'
    ].join('\n');

    const html = renderToStaticMarkup(
      <SimpleMarkdown
        content={md}
        resolveImageSrc={(src) => (src === 'kelas_10/assets/exp.png' ? 'data:image/png;base64,AA==' : undefined)}
      />
    );
    expect(html).toContain('id="bagian-1"');
    expect(html).toContain('<details');
    expect(html).toContain('Kunci Jawaban');
    expect(html).toContain('data:image/png;base64,AA==');
  });

  it('merender bullet Unicode (•) sebagai list terpisah <ul><li> dengan spasi rapi', () => {
    const md = [
      '• **Poin Pertama:** Penjelasan satu.',
      '• **Poin Kedua:** Penjelasan dua.'
    ].join('\n');
    const html = renderToStaticMarkup(<SimpleMarkdown content={md} />);
    expect(html).toContain('<ul');
    expect(html.match(/<li>/g)).toHaveLength(2);
  });

  it('mempertahankan nomor start pada ordered list yang diselingi sub-bullet', () => {
    const md = ['1. Pertama', '• Sub A', '2. Kedua'].join('\n');
    const html = renderToStaticMarkup(<SimpleMarkdown content={md} />);
    expect(html).toContain('start="2"');
  });
});
