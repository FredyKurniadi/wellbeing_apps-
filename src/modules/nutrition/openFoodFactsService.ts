import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { FoodCatalogItem, FoodQualityTag } from './types';

export interface OpenFoodFactsSearchResult {
  barcode: string;
  name: string;
  brands?: string;
  servingSize?: string;
  item: FoodCatalogItem;
}

const OFF_USER_AGENT = 'WellbeingHubApp/1.6 (https://github.com/FredyKurniadi/wellbeing_apps-)';

function safeNum(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function classifyOffQuality(
  sugarGrams: number,
  sodiumMg: number,
  saturatedFatGrams: number
): { quality: FoodQualityTag; cautionImpact?: string } {
  if (sugarGrams >= 15 || sodiumMg >= 700 || saturatedFatGrams >= 8) {
    const reasons: string[] = [];
    if (sugarGrams >= 15) reasons.push(`gula tinggi (${sugarGrams}g)`);
    if (sodiumMg >= 700) reasons.push(`natrium tinggi (${sodiumMg}mg)`);
    if (saturatedFatGrams >= 8) reasons.push(`lemak jenuh tinggi (${saturatedFatGrams}g)`);
    return {
      quality: 'limit',
      cautionImpact: `Perlu dibatasi: ${reasons.join(', ')} per 100g/porsi.`
    };
  }
  if (sugarGrams <= 5 && sodiumMg <= 300) {
    return { quality: 'healthy' };
  }
  return { quality: 'moderate' };
}

export function parseOpenFoodFactsProduct(
  raw: Record<string, unknown>
): OpenFoodFactsSearchResult | null {
  const nameRaw =
    (typeof raw.product_name_id === 'string' && raw.product_name_id.trim()) ||
    (typeof raw.product_name === 'string' && raw.product_name.trim()) ||
    (typeof raw.generic_name === 'string' && raw.generic_name.trim()) ||
    '';

  if (!nameRaw) return null;

  const barcode =
    typeof raw.code === 'string'
      ? raw.code.trim()
      : typeof raw._id === 'string'
        ? raw._id.trim()
        : '';
  const brands = typeof raw.brands === 'string' ? raw.brands.trim() : undefined;
  const servingSize =
    typeof raw.serving_size === 'string' ? raw.serving_size.trim() : undefined;

  const nutriments =
    raw.nutriments && typeof raw.nutriments === 'object'
      ? (raw.nutriments as Record<string, unknown>)
      : {};

  // Prioritaskan per serving jika tersedia, fallback ke per 100g
  const hasServing =
    safeNum(nutriments['energy-kcal_serving']) > 0 ||
    safeNum(nutriments['proteins_serving']) > 0;

  const suffix = hasServing ? '_serving' : '_100g';
  const unitLabel = hasServing && servingSize ? servingSize : '100g/ml';

  const calories = Math.round(safeNum(nutriments[`energy-kcal${suffix}`]));
  const proteinGrams = Math.round(safeNum(nutriments[`proteins${suffix}`]) * 10) / 10;
  const carbsGrams = Math.round(safeNum(nutriments[`carbohydrates${suffix}`]) * 10) / 10;
  const fatGrams = Math.round(safeNum(nutriments[`fat${suffix}`]) * 10) / 10;
  const fiberGrams = Math.round(safeNum(nutriments[`fiber${suffix}`]) * 10) / 10;
  const sugarGrams = Math.round(safeNum(nutriments[`sugars${suffix}`]) * 10) / 10;
  const satFatGrams = Math.round(safeNum(nutriments[`saturated-fat${suffix}`]) * 10) / 10;

  // Open Food Facts menyimpan mineral/vitamin dalam gram -> konversi ke mg
  const toMg = (key: string): number | undefined => {
    const val = safeNum(nutriments[`${key}${suffix}`]);
    if (val <= 0) return undefined;
    // Jika unit eksplisit sudah mg (atau nilai >= 10, kemungkinan besar sudah mg), gunakan apa adanya; jika < 10 anggap gram
    const unit = nutriments[`${key}_unit`];
    if (unit === 'mg') return Math.round(val * 10) / 10;
    return Math.round(val * 1000 * 10) / 10;
  };

  const sodiumGrams = safeNum(nutriments[`sodium${suffix}`]);
  const saltGrams = safeNum(nutriments[`salt${suffix}`]);
  const sodiumMg = Math.round(
    sodiumGrams > 0 ? sodiumGrams * 1000 : saltGrams > 0 ? (saltGrams / 2.5) * 1000 : 0
  );
  const cholesterolMg = toMg('cholesterol');
  const potassiumMg = toMg('potassium');
  const calciumMg = toMg('calcium');
  const ironMg = toMg('iron');
  const vitaminCMg = toMg('vitamin-c');

  const { quality, cautionImpact } = classifyOffQuality(
    sugarGrams,
    sodiumMg,
    satFatGrams
  );

  const displayName = brands ? `${nameRaw} (${brands})` : nameRaw;

  return {
    barcode,
    name: displayName,
    brands,
    servingSize: unitLabel,
    item: {
      id: `off_${barcode || nameRaw.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name: `${displayName} [${unitLabel}]`,
      defaultUnit: unitLabel,
      calories,
      proteinGrams,
      carbsGrams,
      fatGrams,
      fiberGrams,
      sugarGrams,
      sodiumMg,
      caffeineMg: 0,
      saturatedFatGrams: satFatGrams > 0 ? satFatGrams : undefined,
      cholesterolMg,
      potassiumMg,
      calciumMg,
      ironMg,
      vitaminCMg,
      isFriedOrHighSatFat: satFatGrams >= 8,
      quality,
      cautionImpact
    }
  };
}

async function fetchOffJson(url: string): Promise<Record<string, unknown>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error(
      'Tidak ada koneksi internet. Pencarian Open Food Facts membutuhkan internet, atau gunakan Katalog Lokal Offline di bawah.'
    );
  }

  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url,
      headers: {
        'User-Agent': OFF_USER_AGENT,
        Accept: 'application/json'
      }
    });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`Open Food Facts merespons status ${res.status}.`);
    }
    return typeof res.data === 'string'
      ? (JSON.parse(res.data) as Record<string, unknown>)
      : ((res.data ?? {}) as Record<string, unknown>);
  }

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json'
    }
  });
  if (!res.ok) {
    throw new Error(`Open Food Facts merespons status ${res.status}.`);
  }
  return (await res.json()) as Record<string, unknown>;
}

/**
 * Mencari produk berdasarkan kode barcode (EAN/UPC) di Open Food Facts.
 * Gratis tanpa akun & tanpa API key.
 */
export async function lookupOpenFoodFactsByBarcode(
  barcode: string
): Promise<OpenFoodFactsSearchResult | null> {
  const cleanCode = barcode.replace(/\s+/g, '').trim();
  if (!cleanCode) {
    throw new Error('Masukkan kode barcode terlebih dahulu.');
  }
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    cleanCode
  )}.json?fields=code,product_name,product_name_id,generic_name,brands,serving_size,nutriments`;
  const data = await fetchOffJson(url);
  if (data.status === 0 || !data.product || typeof data.product !== 'object') {
    return null;
  }
  return parseOpenFoodFactsProduct(data.product as Record<string, unknown>);
}

/**
 * Mencari daftar makanan/minuman berdasarkan nama produk di Open Food Facts.
 * Gratis tanpa akun & tanpa API key.
 */
export async function searchOpenFoodFactsByName(
  query: string,
  pageSize: number = 12
): Promise<OpenFoodFactsSearchResult[]> {
  const clean = query.trim();
  if (!clean) {
    throw new Error('Masukkan nama makanan/minuman yang ingin dicari.');
  }
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    clean
  )}&search_simple=1&action=process&json=1&page_size=${pageSize}&fields=code,product_name,product_name_id,generic_name,brands,serving_size,nutriments`;

  const data = await fetchOffJson(url);
  const products = Array.isArray(data.products) ? data.products : [];
  const results: OpenFoodFactsSearchResult[] = [];
  for (const p of products) {
    if (p && typeof p === 'object') {
      const parsed = parseOpenFoodFactsProduct(p as Record<string, unknown>);
      if (parsed) results.push(parsed);
    }
  }
  return results;
}
