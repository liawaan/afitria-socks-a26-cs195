// Mengubah hasil harvest etalase publik Shopee afitria89 (read-only) menjadi katalog
// yang dilayani aplikasi. Provenance: docs/DATA-SOURCES.md. Jangan mengedit harga manual.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(here, 'source/products-index.json'), 'utf8'));

const VARIANT_RULES = [
  { id: 'anak', match: /motif anak|kaos kaki anak/i },
  { id: 'muslimah', match: /muslimah|jempol/i },
];

function variantOf(title) {
  for (const rule of VARIANT_RULES) if (rule.match.test(title)) return rule.id;
  return 'lainnya';
}

function parseCard(cardText) {
  const parts = String(cardText).split(' | ').map((p) => p.trim());
  const name = parts[0] ?? '';
  const priceIdx = parts.indexOf('Rp');
  const priceText = priceIdx >= 0 ? parts[priceIdx + 1] ?? '' : '';
  const priceIdr = Number(priceText.replace(/\./g, ''));
  return { name, priceIdr: Number.isFinite(priceIdr) ? priceIdr : 0 };
}

const items = raw.items.map((it) => {
  const { name, priceIdr } = parseCard(it.card_text);
  return {
    id: String(it.itemid),
    name,
    variant: variantOf(name),
    priceIdr,
    shopeeUrl: it.href,
    // Spesifikasi hanya diisi setelah konfirmasi PIC — lihat docs/DATA-SOURCES.md
    sizeCm: null,
    material: null,
    confirmed: false,
  };
});

const catalog = {
  updatedAt: new Date().toISOString(),
  source: raw.store,
  provenance: 'Etalase publik Shopee afitria89, harvest read-only; lihat docs/DATA-SOURCES.md',
  variants: [
    { id: 'muslimah-polos', label: 'Muslimah dewasa — polos', shopeeTab: 'Perlusin Motif Dewasa' },
    { id: 'muslimah-motif', label: 'Muslimah dewasa — motif', shopeeTab: 'Perlusin Motif Dewasa' },
    { id: 'anak-motif', label: 'Motif anak', shopeeTab: 'Lusinan Motif Anak' },
  ],
  items,
};

const outDir = join(here, '..', 'src', 'data');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
console.log(`wrote ${items.length} items, ${catalog.variants.length} variants`);
