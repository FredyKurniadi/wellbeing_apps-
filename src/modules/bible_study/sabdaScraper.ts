import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { buildBiblePassageUrl } from './bibleCatalog';

export interface ScrapedVerse {
  verse: number;
  heading?: string;
  text: string;
}

export interface ScrapedPassageResult {
  passageTitle: string;
  verses: ScrapedVerse[];
  sourceUrl: string;
}

export interface ScrapedDevotionResult {
  dateLabel: string;
  passageRef: string;
  title: string;
  paragraphs: string[];
  sourceUrl: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanVerseSnippet(rawHtml: string): string {
  // Potong sebelum blok navigasi/link eksternal SABDA (passage.php, bible.php, verse.php, form, tabel)
  const truncated = rawHtml.split(
    /(?:<table\b|<form\b|<hr\b|<p\b|<a\b[^>]*href=["'][^"']*(?:passage\.php|bible\.php|verse\.php|search\.php))/i
  )[0];
  return stripTags(truncated)
    .replace(/\b(?:https?:\/\/\S+|[a-z0-9_-]+\.php\?\S*)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchHtmlFromUrl(url: string): Promise<string> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'Tidak ada koneksi internet. Sambungkan ke Wi-Fi atau data seluler untuk memuat konten dari SABDA.'
    );
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'text',
        headers: {
          'User-Agent': 'WellbeingHubAndroid/1.6'
        }
      });
      if (res.status < 200 || res.status >= 300) {
        throw new Error(`Server mengembalikan status ${res.status}.`);
      }
      return typeof res.data === 'string' ? res.data : String(res.data ?? '');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Tidak dapat terhubung ke SABDA (${msg}). Periksa koneksi internet Anda.`
      );
    }
  }

  try {
    const proxyUrl = `/api/sabda?url=${encodeURIComponent(url)}`;
    const proxyRes = await fetch(proxyUrl);
    const proxyType = proxyRes.headers.get('content-type') || '';
    if (proxyRes.ok && !proxyType.includes('application/json')) {
      const text = await proxyRes.text();
      if (text && !text.includes('id="root"')) {
        return text;
      }
    }
  } catch {
    // Lanjutkan ke fallback direct fetch jika proxy lokal tidak tersedia
  }

  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Server mengembalikan status ${res.status}.`);
    }
    return await res.text();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Gagal memuat langsung dari browser (${msg}). Di APK Android fitur ini berjalan langsung tanpa CORS, atau buka sumber di browser.`
    );
  }
}

export function parseSabdaPassageHtml(
  html: string,
  sourceUrl: string = ''
): ScrapedPassageResult {
  const sanitizedHtml = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const titleMatch = sanitizedHtml.match(/<title>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch
    ? stripTags(titleMatch[1]).replace(/\s*-\s*Tampilan Daftar Ayat.*$/i, '')
    : 'Pasal Alkitab';

  const verses: ScrapedVerse[] = [];
  // Setiap ayat ditandai <div class="paragraphtitle">...</div> opsional + <a ...><span class="vref">1:1</span></a> teks...
  const tokenRegex =
    /<div\s+class=["']paragraphtitle["'][^>]*>([\s\S]*?)<\/div>|<span\s+class=["']vref["'][^>]*>\s*\d+:(\d+)\s*<\/span>\s*<\/a>([\s\S]*?)(?=<div\s+class=["']paragraphtitle["']|<a\b[^>]*>\s*<span\s+class=["']vref["']|<\/td>|<\/tr>|<\/table>|<table\b|<hr\b|<p\b|<div\s+class=["'](?:verse|nav|footer)|$)/gi;

  let pendingHeading: string | undefined;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(sanitizedHtml)) !== null) {
    if (match[1] !== undefined) {
      const h = stripTags(match[1]);
      if (h) pendingHeading = h;
      continue;
    }
    const verseNum = Number(match[2]);
    const cleanText = cleanVerseSnippet(match[3] ?? '');
    if (!Number.isNaN(verseNum) && cleanText) {
      verses.push({
        verse: verseNum,
        heading: pendingHeading,
        text: cleanText
      });
      pendingHeading = undefined;
    }
  }

  return {
    passageTitle: rawTitle,
    verses,
    sourceUrl
  };
}

export function buildSabdaDevotionUrl(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return 'https://sabda.org/publikasi/e-sh';
  const [y, m, d] = parts;
  return `https://sabda.org/publikasi/e-sh/${y}/${m}/${d}`;
}

export function parseSabdaDevotionHtml(
  html: string,
  sourceUrl: string = ''
): ScrapedDevotionResult {
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const scope = articleMatch ? articleMatch[1] : html;

  const dateMatch = scope.match(
    /<span\s+class=["']wn["'][^>]*>\s*<b>([\s\S]*?)<\/b>\s*<\/span>/i
  );
  const dateLabel = dateMatch ? stripTags(dateMatch[1]) : '';

  const h1Match = scope.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  let passageRef = '';
  let title = 'e-Santapan Harian';
  if (h1Match) {
    const h1Html = h1Match[1];
    const refMatch = h1Html.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
    if (refMatch) {
      passageRef = stripTags(refMatch[1]);
    }
    const titleOnly = h1Html.replace(/<a[^>]*>[\s\S]*?<\/a>/i, '');
    const cleanTitle = stripTags(titleOnly);
    if (cleanTitle) title = cleanTitle;
  }

  const paragraphs: string[] = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(scope)) !== null) {
    const txt = stripTags(pMatch[1]);
    // Skip footer metadata blocks (Alamat Kontak / Penanggung Jawab)
    if (
      !txt ||
      txt.startsWith('Alamat Kontak') ||
      txt.startsWith('Penanggung Jawab:') ||
      txt.includes('subscribe-i-kan-akar-Santapan-Harian')
    ) {
      continue;
    }
    paragraphs.push(txt);
  }

  return {
    dateLabel,
    passageRef,
    title,
    paragraphs,
    sourceUrl
  };
}

export async function fetchSabdaPassage(
  bookName: string,
  chapter: number
): Promise<ScrapedPassageResult> {
  const url = buildBiblePassageUrl(bookName, chapter);
  const html = await fetchHtmlFromUrl(url);
  const parsed = parseSabdaPassageHtml(html, url);
  if (parsed.verses.length === 0) {
    throw new Error('Tidak dapat mem-parsing ayat dari halaman SABDA.');
  }
  return parsed;
}

export async function fetchSabdaDevotion(
  isoDate: string
): Promise<ScrapedDevotionResult> {
  const url = buildSabdaDevotionUrl(isoDate);
  const html = await fetchHtmlFromUrl(url);
  const parsed = parseSabdaDevotionHtml(html, url);
  if (parsed.paragraphs.length === 0) {
    throw new Error('Konten renungan untuk tanggal ini belum tersedia di e-SH SABDA.');
  }
  return parsed;
}
