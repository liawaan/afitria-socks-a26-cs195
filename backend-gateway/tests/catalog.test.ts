import { describe, expect, it } from 'vitest';
import catalog from '../src/data/catalog.json';

describe('catalog.json', () => {
  it('has the 47 harvested products with unique ids', () => {
    expect(catalog.items.length).toBe(47);
    expect(new Set(catalog.items.map((i) => i.id)).size).toBe(47);
  });

  it('only links to the official Shopee storefront', () => {
    for (const item of catalog.items) {
      expect(item.shopeeUrl).toMatch(/^https:\/\/shopee\.co\.id\//);
      expect(item.priceIdr).toBeGreaterThan(0);
    }
  });

  it('exposes at least the three wholesale variants used by the form', () => {
    expect(catalog.variants.length).toBeGreaterThanOrEqual(3);
    for (const v of catalog.variants) expect(v.id).toMatch(/^[a-z0-9-]+$/);
  });
});
