import { describe, expect, it } from 'vitest';
import { filterItems, formatRupiah } from './catalog';
import type { CatalogItem } from './api';

const make = (over: Partial<CatalogItem>): CatalogItem => ({
  id: '1',
  name: 'Kaos kaki',
  variant: 'muslimah',
  priceIdr: 40000,
  shopeeUrl: 'https://shopee.co.id/afitria89',
  sizeCm: null,
  material: null,
  confirmed: false,
  ...over,
});

const items: CatalogItem[] = [
  make({ id: 'a', name: 'Kaos kaki muslimah polos', variant: 'muslimah' }),
  make({ id: 'b', name: 'Kaos kaki motif anak lucu', variant: 'anak' }),
  make({ id: 'c', name: 'Kaos kaki motif dewasa', variant: 'muslimah' }),
  make({ id: 'd', name: 'Kaos kaki lainnya', variant: 'lainnya' }),
];

describe('filterItems', () => {
  it('keeps only the anak variant when that filter is active', () => {
    expect(filterItems(items, 'anak', '').map((i) => i.id)).toEqual(['b']);
  });

  it('narrows by search query case-insensitively', () => {
    expect(filterItems(items, 'all', 'MOTIF').map((i) => i.id)).toEqual(['b', 'c']);
  });

  it('returns the whole variant when the query is empty', () => {
    expect(filterItems(items, 'muslimah', '   ').map((i) => i.id)).toEqual(['a', 'c']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterItems(items, 'all', 'tidak ada')).toEqual([]);
  });
});

describe('formatRupiah', () => {
  it('formats with a dot thousands separator', () => {
    expect(formatRupiah(40000)).toBe('Rp 40.000');
  });
});
