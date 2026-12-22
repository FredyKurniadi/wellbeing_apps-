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
});
