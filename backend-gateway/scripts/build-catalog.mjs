// Mengubah dataset bersih DS (data/products.csv) menjadi katalog khusus kaos kaki
// yang dilayani backend-gateway. Provenance: docs/DATA-SOURCES.md.
// Item non-kaos-kaki (Hanger, Plastik bungkus, Manset tangan) disaring sesuai arahan PIC (2 Des 2026).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
const productsCsvPath = join(repoRoot, 'data', 'products.csv');

const NON_SOCK_PATTERN = /hanger|gantungan|plastik\s*bungkus|manset/i;

const VARIANT_RULES = [
  { id: 'anak', match: /\banak\b|paud|tk\b|karakter|pita/i },
  { id: 'sekolah', match: /\bsekolah\b|pramuka|paskibra/i },
  { id: 'pria', match: /\bpria\b|mensock|kantoran|hidden\s*sock|cowo/i },
  { id: 'muslimah', match: /muslimah|jempol/i },
];

export function parseCsv(content) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const ch = content[i];
    const next = content[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows
    .slice(1)
    .filter((cols) => cols.length > 1)
    .map((cols) => Object.fromEntries(header.map((key, idx) => [key, (cols[idx] ?? '').trim()])));
}

export function variantOf(title) {
  for (const rule of VARIANT_RULES) {
    if (rule.match.test(title)) return rule.id;
  }
  return 'lainnya';
}

export function extractSizeCm(row) {
  const haystack = `${row.clean_deskripsi ?? ''} ${row.deskripsi ?? ''}`;
  const match = haystack.match(/\b(\d{2})\s*(?:[-–]\s*\d{2}\s*)?cm\b/i);
  if (!match) return null;
  const cm = Number(match[1]);
  return Number.isFinite(cm) && cm >= 10 && cm <= 60 ? cm : null;
}

export function buildCatalogFromCsv(csvText) {
  const rows = parseCsv(csvText);
  const seen = new Set();
  const items = [];

  for (const row of rows) {
    const id = String(row.id_produk ?? '').trim();
    const name = String(row.nama_produk ?? '').trim();
    if (!id || !name || seen.has(id)) continue;
    if (NON_SOCK_PATTERN.test(name)) continue;

    const priceIdr = Math.round(Number(row.harga_min) || Number(row.harga_max) || 0);
    const shopeeUrl = String(row.url ?? '').trim();
    if (!shopeeUrl.startsWith('https://shopee.co.id/') || priceIdr <= 0) continue;

    seen.add(id);
    items.push({
      id,
      name,
      variant: variantOf(name),
      priceIdr,
      shopeeUrl,
      sizeCm: extractSizeCm(row),
      material: row.clean_bahan || null,
      confirmed: Boolean(row.clean_bahan),
    });
  }

  return {
    updatedAt: '2026-12-17T00:00:00.000Z',
    source: 'https://shopee.co.id/afitria89',
    provenance: 'Dataset bersih DS (data/products.csv) khusus produk kaos kaki dari etalase publik Shopee afitria89; lihat docs/DATA-SOURCES.md',
    variants: [
      { id: 'muslimah-polos', label: 'Muslimah dewasa (polos)', shopeeTab: 'Perlusin Motif Dewasa' },
      { id: 'muslimah-motif', label: 'Muslimah dewasa (motif)', shopeeTab: 'Perlusin Motif Dewasa' },
      { id: 'anak-motif', label: 'Motif anak', shopeeTab: 'Lusinan Motif Anak' },
      { id: 'sekolah-pe', label: 'Sekolah (katun PE)', shopeeTab: 'Kaos Kaki Sekolah' },
      { id: 'pria-kantoran', label: 'Pria kantoran & harian', shopeeTab: 'Kaos Kaki Pria' },
    ],
    items,
  };
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const csvText = readFileSync(productsCsvPath, 'utf8');
  const catalog = buildCatalogFromCsv(csvText);
  const outDir = join(here, '..', 'src', 'data');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  console.log(`wrote ${catalog.items.length} sock items, ${catalog.variants.length} variants`);
}
