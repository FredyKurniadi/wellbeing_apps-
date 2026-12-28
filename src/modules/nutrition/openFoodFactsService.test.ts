import { describe, expect, it } from 'vitest';
import { parseOpenFoodFactsProduct } from './openFoodFactsService';

describe('openFoodFactsService', () => {
  it('mem-parsing produk Open Food Facts dengan nilai gizi per serving', () => {
    const parsed = parseOpenFoodFactsProduct({
      code: '8991002101122',
      product_name: 'Susu Kedelai',
      brands: 'Contoh Brand',
      serving_size: '250 ml',
      nutriments: {
        'energy-kcal_serving': 130,
        proteins_serving: 6,
        carbohydrates_serving: 14,
        fat_serving: 4.5,
        sugars_serving: 10,
        sodium_serving: 0.12
      }
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.barcode).toBe('8991002101122');
    expect(parsed?.item.calories).toBe(130);
    expect(parsed?.item.proteinGrams).toBe(6);
    expect(parsed?.item.sodiumMg).toBe(120);
    expect(parsed?.item.quality).toBe('moderate');
  });

  it('menandai produk tinggi gula/natrium sebagai limit beserta dampaknya', () => {
    const parsed = parseOpenFoodFactsProduct({
      code: '8999999999999',
      product_name: 'Minuman Soda Manis',
      nutriments: {
        'energy-kcal_100g': 45,
        sugars_100g: 22,
        salt_100g: 0.2
      }
    });

    expect(parsed?.item.quality).toBe('limit');
    expect(parsed?.item.cautionImpact).toContain('gula tinggi');
  });
});
