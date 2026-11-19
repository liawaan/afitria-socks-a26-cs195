import type { CatalogItem } from './api';

export type CatalogFilter = 'all' | 'muslimah' | 'anak' | 'lainnya';

export function filterItems(items: CatalogItem[], filter: CatalogFilter, query: string): CatalogItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter !== 'all' && item.variant !== filter) return false;
    if (!q) return true;
    return item.name.toLowerCase().includes(q);
  });
}

export const formatRupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
