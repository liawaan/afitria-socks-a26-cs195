import { describe, expect, it } from 'vitest';
import catalog from '../src/data/catalog.json';

describe('catalog.json', () => {
  it('has 49 clean sock-only products with unique ids and no corrupted or non-sock entries', () => {
    expect(catalog.items.length).toBe(49);
    expect(new Set(catalog.items.map((i) => i.id)).size).toBe(49);

    for (const item of catalog.items) {
      expect(item.name).not.toMatch(/^(-\d+%|TOP|Habis)$/i);
      expect(item.name).not.toMatch(/hanger|gantungan|plastik\s*bungkus|manset/i);
      expect(item.material).toBeTruthy();
    }
  });

  it('only links to the official Shopee storefront with positive prices', () => {
    for (const item of catalog.items) {
      expect(item.shopeeUrl).toMatch(/^https:\/\/shopee\.co\.id\//);
      expect(item.priceIdr).toBeGreaterThan(0);
    }
  });

  it('exposes the five wholesale variants including legacy ids', () => {
    const ids = catalog.variants.map((v) => v.id);
    expect(ids).toEqual([
      'muslimah-polos',
      'muslimah-motif',
      'anak-motif',
      'sekolah-pe',
      'pria-kantoran',
    ]);
  });
});
