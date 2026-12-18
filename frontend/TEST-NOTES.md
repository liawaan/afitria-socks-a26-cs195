# Catatan Pengujian Frontend (`frontend/`)

Diperbarui: **17 Desember 2026** (Pasca-audit Full-Stack `fix/fs-audit-final`).

## Cakupan Aplikasi Aktif
Aplikasi React 19 + Vite 8 + TypeScript (`strict: true`) *single-page* di `/`:
- **Hero & Statistik Toko** (`src/App.tsx`): tersinkron dengan `GET /api/v1/stats` (fallback statis: `71.158+` terjual, rating `4,9 / 5`, `49` varian kaos kaki, `3,6 rb` pengikut).
- **Gallery Produk & Rekomendasi DS** (`src/components/ProductGallery.tsx`): memuat 12 produk rekomendasi + 3 insight dari `GET /api/v1/recommendations` (fallback statis `src/data/recommendations.json`), filter kategori (`Semua`, `Muslimah`, `Anak`, `Sekolah`, `Pria/Harian`), kisaran harga, badge DS, bahan, ukuran, dan blok `#spesifikasi`.
- **Cara Pemesanan** (`src/components/HowToOrder.tsx`): panduan eceran Shopee & partai besar (termasuk langkah persetujuan privasi UU PDP) + tombol pintas Afitria AI.
- **Formulir Pesan Partai Besar** (`src/components/WholesaleForm.tsx`): 5 varian grosir, validasi lapangan + fokus otomatis ke field error pertama, kotak persetujuan UU PDP (`consent: true` dikirim ke gateway), pratinjau pesan WA, badge Skor Lead (`Panas`/`Hangat`/`Dingin`) beserta alasannya, penanganan error `400`/`429`/`502`.
- **Pop-up Afitria AI** (`src/components/AssistantWidget.tsx`): disclaimer batasan permanen, tombol pintas **Hubungi Admin**, 1-klik kirim chip contoh & `clarify`, CTA sekunder multi-intent, penanda `degraded`, penanganan error `429`/`400`, restorasi fokus saat tutup (`Escape`/`×`), target sentuh ≥ 44px.
- **Footer Privasi & Operasional** (`src/App.tsx`): jam operasional, tips pengiriman, tautan Maps/Shopee/Facebook, dan ringkasan Pemberitahuan Privasi UU PDP No. 27/2022.

## Perintah Verifikasi
```bash
cd frontend
npm run lint   # oxlint: 0 warning, 0 error
npm test       # vitest run: 4 file, 28 tes lulus
npm run build  # tsc -b (strict) && vite build
```
