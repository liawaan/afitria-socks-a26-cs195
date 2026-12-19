/**
 * Regenerate clean sock-only store-facts.json from data/products.csv (without Hanger/Plastik/Manset
 * and without local developer filesystem paths), mirror it to both design/data/ and
 * backend-gateway/src/data/, and sync data/rekomendasi.json into gateway & frontend.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCsv } from './build-catalog.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const productsCsvPath = path.join(repoRoot, 'data', 'products.csv');
const recommendationsSource = path.join(repoRoot, 'data', 'rekomendasi.json');

const NON_SOCK_PATTERN = /hanger|gantungan|plastik\s*bungkus|manset/i;

function formatIdNumber(n) {
  return Math.round(n).toLocaleString('id-ID');
}

function buildStoreFacts(csvText) {
  const rows = parseCsv(csvText).filter((r) => r.nama_produk && !NON_SOCK_PATTERN.test(r.nama_produk));
  const soldTotal = rows.reduce((sum, r) => sum + (Number(r.terjual_numeric) || 0), 0);
  const priceMins = rows.map((r) => Number(r.harga_min)).filter((n) => Number.isFinite(n) && n > 0);
  const priceMaxs = rows.map((r) => Number(r.harga_max)).filter((n) => Number.isFinite(n) && n > 0);
  const priceMin = Math.min(...priceMins);
  const priceMax = Math.max(...priceMaxs);

  const topFive = [...rows]
    .sort((a, b) => (Number(b.terjual_numeric) || 0) - (Number(a.terjual_numeric) || 0))
    .slice(0, 5)
    .map((r) => {
      const sold = Number(r.terjual_numeric) || 0;
      return {
        id: Number(r.id_produk),
        title: r.nama_produk,
        sold,
        display: formatIdNumber(sold),
      };
    });

  const verified = [
    {
      key: 'sold_total',
      label: 'Unit terjual',
      value: soldTotal,
      display: `${formatIdNumber(soldTotal)}+`,
      note: `batas bawah kumulatif dari ${rows.length} produk kaos kaki pada data/products.csv (non-kaos-kaki dikecualikan)`,
      source: 'data/products.csv (dataset bersih DS, katalog publik Shopee afitria89)',
    },
    {
      key: 'variants',
      label: 'Varian kaos kaki',
      value: rows.length,
      display: String(rows.length),
      note: 'khusus produk kaos kaki (aksesoris kemasan dan non-kaos-kaki dikecualikan)',
      source: 'data/products.csv (dataset bersih DS)',
    },
    {
      key: 'price_min',
      label: 'Harga terendah',
      value: priceMin,
      display: formatIdNumber(priceMin),
      note: 'harga eceran per pasang terendah khusus kaos kaki',
      source: 'data/products.csv (kolom harga_min)',
    },
    {
      key: 'price_max',
      label: 'Harga tertinggi',
      value: priceMax,
      display: formatIdNumber(priceMax),
      note: 'harga paket grosir/lusinan tertinggi di etalase Shopee',
      source: 'data/products.csv (kolom harga_max)',
    },
    {
      key: 'rating',
      label: 'Penilaian toko',
      display: '4,9',
      value: 4.9,
      note: 'dari 5',
      source: 'Profil toko publik Shopee afitria89',
    },
    {
      key: 'reviews',
      label: 'Ulasan',
      display: '26,9 rb',
      value: 26900,
      note: 'dibulatkan Shopee',
      source: 'Profil toko publik Shopee afitria89',
    },
    {
      key: 'followers',
      label: 'Pengikut toko',
      display: '3,6 rb',
      value: 3600,
      note: 'dibulatkan Shopee',
      source: 'Profil toko publik Shopee afitria89',
    },
    ...topFive.map((item, idx) => ({
      key: `top_${idx + 1}`,
      label: `Terlaris #${idx + 1}`,
      value: item.sold,
      display: `${item.display} terjual`,
      note: item.title.slice(0, 60),
      source: 'data/products.csv (kolom terjual_numeric)',
    })),
  ];

  return {
    generated_at: '2026-12-17T00:00:00+07:00',
    harvest: 'data/products.csv',
    harvest_date: '2026-12-07',
    store: {
      name: 'Afitria Socks',
      shopee: 'https://shopee.co.id/afitria89',
      maps: 'https://maps.app.goo.gl/o4pVLV9Bo6DtWJv76',
      hours: 'Senin-Sabtu, 08.00-16.00 WIB',
      address: 'Jl. Raya Pd. Ungu Permai Sek. 5 No.11 Blok N6, Babelan, Bekasi 17610',
    },
    verified,
    unverified: [
      {
        key: 'since',
        label: 'Sejak',
        display: '2016',
        value: 2016,
        verified: false,
        source: 'placeholder pemilik - belum diverifikasi',
      },
      {
        key: 'repeat_buyers',
        label: 'Pembeli yang kembali',
        display: '8 dari 10',
        value: 0.8,
        verified: false,
        source: 'placeholder pemilik - belum diverifikasi',
      },
      {
        key: 'provinces',
        label: 'Provinsi tujuan',
        display: '34',
        value: 34,
        verified: false,
        source: 'placeholder pemilik - belum diverifikasi',
      },
    ],
    showUnverified: false,
    top: topFive,
  };
}

const csvText = readFileSync(productsCsvPath, 'utf8');
const facts = buildStoreFacts(csvText);
const serialized = JSON.stringify(facts, null, 2) + '\n';

const designFactsPath = path.join(repoRoot, 'design', 'data', 'store-facts.json');
const gatewayFactsPath = path.join(repoRoot, 'backend-gateway', 'src', 'data', 'store-facts.json');
mkdirSync(path.dirname(designFactsPath), { recursive: true });
mkdirSync(path.dirname(gatewayFactsPath), { recursive: true });
writeFileSync(designFactsPath, serialized, 'utf8');
writeFileSync(gatewayFactsPath, serialized, 'utf8');

const gatewayRecsPath = path.join(repoRoot, 'backend-gateway', 'src', 'data', 'recommendations.json');
const frontendRecsPath = path.join(repoRoot, 'frontend', 'src', 'data', 'recommendations.json');
mkdirSync(path.dirname(frontendRecsPath), { recursive: true });
copyFileSync(recommendationsSource, gatewayRecsPath);
copyFileSync(recommendationsSource, frontendRecsPath);

const rootOpenapiPath = path.join(repoRoot, 'backend-gateway', 'openapi.json');
const bundledOpenapiPath = path.join(repoRoot, 'backend-gateway', 'src', 'data', 'openapi.json');
copyFileSync(rootOpenapiPath, bundledOpenapiPath);

console.log(
  `synced store-facts.json (${facts.verified.length} verified metrics, top_1=${facts.top[0]?.id}), recommendations.json & openapi.json`,
);
