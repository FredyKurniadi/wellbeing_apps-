import { useEffect, useState, type ReactNode } from 'react';
import katex from 'katex';
import { Check, Copy, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { copyTextToClipboard } from '@shared/ui/clipboard';

interface SimpleMarkdownProps {
  content: string;
  resolveImageSrc?: (src: string) => string | undefined;
}

function renderLatexHtml(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false
    });
  } catch {
    return tex;
  }
}

function renderInline(text: string): ReactNode[] {
  // Split display/inline math ($$...$$, \[...\], \(...\), $...$), anchor link [label](#id), inline code `...`, bold **...**, dan italic *...*
  const tokens = text.split(
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\[[^\]]+\]\(#[^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+?\*)/g
  );
  return tokens.map((token, idx) => {
    if (
      (token.startsWith('$$') && token.endsWith('$$') && token.length >= 4) ||
      (token.startsWith('\\[') && token.endsWith('\\]') && token.length >= 4)
    ) {
      const tex = token.slice(2, -2);
      return (
        <span
          key={idx}
          className="my-1 block max-w-full overflow-x-auto overflow-y-hidden py-0.5 text-center no-scrollbar"
          dangerouslySetInnerHTML={{ __html: renderLatexHtml(tex, true) }}
        />
      );
    }
    if (
      (token.startsWith('\\(') && token.endsWith('\\)')) ||
      (token.startsWith('$') && token.endsWith('$') && token.length >= 2)
    ) {
      const tex = token.startsWith('\\(')
        ? token.slice(2, -2)
        : token.slice(1, -1);
      return (
        <span
          key={idx}
          className="inline align-baseline"
          dangerouslySetInnerHTML={{ __html: renderLatexHtml(tex, false) }}
        />
      );
    }
    const anchorLinkMatch = token.match(/^\[([^\]]+)\]\(#([^)]+)\)$/);
    if (anchorLinkMatch) {
      const [, label, targetId] = anchorLinkMatch;
      return (
        <button
          key={idx}
          type="button"
          onClick={() => {
            const el = document.getElementById(targetId);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="inline font-semibold text-indigo-600 underline decoration-indigo-300 underline-offset-2 dark:text-indigo-400"
        >
          {label}
        </button>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="break-words rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-violet-700 dark:bg-slate-800 dark:text-violet-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-bold text-slate-900 dark:text-white">
          {renderInline(token.slice(2, -2))}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 3) {
      return (
        <em key={idx} className="italic text-slate-800 dark:text-slate-200">
          {renderInline(token.slice(1, -1))}
        </em>
      );
    }
    return token;
  });
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="max-w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-400">
        <span className="font-mono font-semibold uppercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Tersalin' : 'Salin'}</span>
        </button>
      </div>
      <pre className="max-w-full overflow-x-auto p-3 font-mono text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function normalizeMarkdownInput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\u0008/g, '\\b')
    .replace(/\u000c/g, '\\f')
    .replace(/([^\n])\t(?=[a-zA-Z])/g, '$1\\t')
    .replace(/\r(?=[a-mo-zA-Z])/g, '\\r')
    // Ubah literal "\n" (hasil double-escape dari JSON AI) menjadi baris baru asli,
    // tanpa merusak perintah LaTeX seperti \nabla, \neq, \nu, \neg, \not, \ni, \newline
    .replace(
      /\\n(?!(?:abla|eq|eg|exists|atural|otin|parallel|subset|ewline|oindent|ormalsize|(?:u|i)(?![a-zA-Z])))/g,
      '\n'
    );
}

function FullscreenImageViewer({
  src,
  alt,
  onClose
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5">
        <p className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-200">
          {alt}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.5).toFixed(2))))}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white active:bg-white/20"
            aria-label="Perkecil gambar"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[44px] text-center text-[11px] font-bold">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(2))))}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white active:bg-white/20"
            aria-label="Perbesar gambar"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white active:bg-white/20"
            aria-label="Reset zoom"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 items-center gap-1 rounded-lg bg-rose-600 px-3 text-xs font-bold text-white active:bg-rose-700"
            aria-label="Tutup tampilan penuh"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>
      </div>

      <div
        className="flex flex-1 items-center justify-center overflow-auto p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          onClick={() => setZoom((z) => (z === 1 ? 2 : 1))}
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center'
          }}
          className="max-h-full max-w-full cursor-zoom-in select-none rounded-lg object-contain transition-transform duration-150"
        />
      </div>
    </div>
  );
}

/**
 * Renderer Markdown + LaTeX (KaTeX) + Code Block ringan untuk materi belajar offline.
 * Mendukung heading, list, tabel, blok kode (dengan tombol salin), serta math inline/display.
 */
export function SimpleMarkdown({ content, resolveImageSrc }: SimpleMarkdownProps) {
  const [fullscreenImg, setFullscreenImg] = useState<{ src: string; alt: string } | null>(null);
  const lines = normalizeMarkdownInput(content).split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // HTML anchor <a id="..."></a>
    const anchorMatch = trimmed.match(/^<a\s+id=["']([^"']+)["']\s*><\/a>$/i);
    if (anchorMatch) {
      blocks.push(<span key={`anc-${i}`} id={anchorMatch[1]} className="block scroll-mt-16" />);
      i++;
      continue;
    }

    // Collapsible <details> ... <summary>...</summary> ... </details>
    if (/^<details>/i.test(trimmed)) {
      const detailLines: string[] = [];
      i++;
      while (i < lines.length && !/<\/details>/i.test(lines[i].trim())) {
        detailLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const joined = detailLines.join('\n');
      const sumMatch = joined.match(/<summary>([\s\S]*?)<\/summary>/i);
      const summaryText = sumMatch ? sumMatch[1].trim() : 'Detail Penjelasan';
      const innerContent = sumMatch
        ? joined.replace(/<summary>[\s\S]*?<\/summary>/i, '').trim()
        : joined.trim();
      blocks.push(
        <details
          key={`det-${i}`}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40"
        >
          <summary className="cursor-pointer font-bold text-indigo-700 dark:text-indigo-300">
            {summaryText}
          </summary>
          <div className="mt-2.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
            <SimpleMarkdown content={innerContent} resolveImageSrc={resolveImageSrc} />
          </div>
        </details>
      );
      continue;
    }

    // Markdown image ![alt](src)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const [, altText, rawSrc] = imgMatch;
      const resolvedSrc = resolveImageSrc ? resolveImageSrc(rawSrc.trim()) : rawSrc.trim();
      blocks.push(
        <figure
          key={`img-${i}`}
          className="my-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
          onContextMenu={(e) => e.preventDefault()}
        >
          {resolvedSrc ? (
            <button
              type="button"
              onClick={() =>
                setFullscreenImg({
                  src: resolvedSrc,
                  alt: altText || 'Ilustrasi materi'
                })
              }
              className="block w-full cursor-zoom-in"
              aria-label={`Perbesar gambar ${altText || 'ilustrasi materi'}`}
            >
              <img
                src={resolvedSrc}
                alt={altText || 'Ilustrasi materi'}
                draggable={false}
                className="mx-auto max-h-[420px] w-auto max-w-full select-none rounded-lg object-contain"
              />
            </button>
          ) : (
            <div className="rounded-lg bg-slate-100 p-4 text-center text-[11px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              Gambar ({altText || rawSrc}) membutuhkan koneksi internet untuk dimuat.
            </div>
          )}
          {altText && (
            <figcaption className="mt-1.5 text-center text-[11px] italic text-slate-500 dark:text-slate-400">
              {altText}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // Display Math block: $$ ... $$ atau \[ ... \]
    if (trimmed.startsWith('$$') || trimmed.startsWith('\\[')) {
      const isBracket = trimmed.startsWith('\\[');
      const endDelim = isBracket ? '\\]' : '$$';
      const startLen = 2;

      if (trimmed.endsWith(endDelim) && trimmed.length > 4) {
        const tex = trimmed.slice(startLen, -2);
        blocks.push(
          <div
            key={`math-${i}`}
            className="max-w-full overflow-x-auto overflow-y-hidden py-2 text-center no-scrollbar"
            dangerouslySetInnerHTML={{ __html: renderLatexHtml(tex, true) }}
          />
        );
        i++;
        continue;
      }

      const mathLines: string[] = [trimmed.slice(startLen)];
      i++;
      while (i < lines.length && !lines[i].trim().endsWith(endDelim)) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) {
        const last = lines[i].trim();
        mathLines.push(last.slice(0, last.length - 2));
        i++;
      }
      blocks.push(
        <div
          key={`math-${i}`}
          className="max-w-full overflow-x-auto overflow-y-hidden py-2 text-center no-scrollbar"
          dangerouslySetInnerHTML={{
            __html: renderLatexHtml(mathLines.join('\n'), true)
          }}
        />
      );
      continue;
    }

    // Fenced code block ```lang
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <CodeBlock key={`code-${i}`} language={language} code={codeLines.join('\n')} />
      );
      continue;
    }

    // Markdown table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const headers = parseTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`tbl-${i}`}
          className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
        >
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={idx}
                    className="border-b border-slate-200 px-3 py-2 font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100"
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-b border-slate-100 last:border-b-0 dark:border-slate-800"
                >
                  {headers.map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 text-slate-700 dark:text-slate-300"
                    >
                      {renderInline(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings (#, ##, ###, dengan atau tanpa spasi)
    if (/^#{1,6}(\s+|$)/.test(trimmed)) {
      const levelMatch = trimmed.match(/^(#{1,6})\s*(.*)$/);
      const level = levelMatch ? levelMatch[1].length : 2;
      const text = levelMatch ? levelMatch[2] : trimmed.replace(/^#+/, '');
      if (!text) {
        i++;
        continue;
      }
      if (level >= 3) {
        blocks.push(
          <h4
            key={`h3-${i}`}
            className="pt-1 text-sm font-bold text-slate-900 dark:text-white"
          >
            {renderInline(text)}
          </h4>
        );
      } else {
        blocks.push(
          <h3
            key={`h2-${i}`}
            className="pt-1.5 text-base font-bold text-slate-900 dark:text-white"
          >
            {renderInline(text)}
          </h3>
        );
      }
      i++;
      continue;
    }

    // Horizontal rule (--- / ***)
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-slate-200 dark:border-slate-700" />);
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="border-l-2 border-violet-500 pl-3 text-xs italic leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered list (-, *, atau bullet Unicode •, ●, ◦, ▪; mendukung sub-indentasi spasi)
    if (/^[-*•●◦▪]\s+/.test(trimmed)) {
      const items: { text: string; indented: boolean }[] = [];
      while (i < lines.length && /^[-*•●◦▪]\s+/.test(lines[i].trim())) {
        const rawLine = lines[i];
        const indented = /^\s{2,}[-*•●◦▪]\s+/.test(rawLine);
        items.push({
          text: rawLine.trim().replace(/^[-*•●◦▪]\s+/, ''),
          indented
        });
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {items.map((it, idx) => (
            <li key={idx} className={it.indented ? 'ml-4 list-[circle]' : undefined}>
              {renderInline(it.text)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (mempertahankan nomor awal start={...} jika terputus sub-bullet)
    if (/^\d+\.\s+/.test(trimmed)) {
      const firstNumMatch = trimmed.match(/^(\d+)\.\s+/);
      const startNum = firstNumMatch ? Number(firstNumMatch[1]) || 1 : 1;
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          start={startNum}
          className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
        >
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (selalu konsumsi minimal 1 baris agar tidak pernah infinite loop)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,6}(\s+|$)/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('\\[') &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*_]{3,}$/.test(lines[i].trim()) &&
      !/^[-*•●◦▪]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^→\s+/.test(lines[i].trim()) &&
      !/^<details>/i.test(lines[i].trim()) &&
      !/^<a\s+id=["'][^"']+["']\s*><\/a>$/i.test(lines[i].trim()) &&
      !/^!\[[^\]]*\]\([^)]+\)$/.test(lines[i].trim()) &&
      !(
        lines[i].trim().startsWith('|') &&
        i + 1 < lines.length &&
        /^\|?[\s:-]+\|/.test(lines[i + 1].trim())
      )
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-3 break-words [overflow-wrap:anywhere]">
      {blocks}
      {fullscreenImg && (
        <FullscreenImageViewer
          src={fullscreenImg.src}
          alt={fullscreenImg.alt}
          onClose={() => setFullscreenImg(null)}
        />
      )}
    </div>
  );
}
