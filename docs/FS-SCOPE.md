# Sisa pekerjaan FS dan keputusannya

Sumber kewajiban: `Asah_2026_Capstone_Playbook.md` baris 279–291 (Main Quest FS) dan 336–359
(Side Quest FS).

## Keputusan teknis

| Keputusan | Nilai |
|---|---|
| Hosting frontend | Vercel (Free Tier), project `afitria-socks`, branch `main`, root `frontend/` |
| Hosting gateway | Vercel (Fluid Compute, Free Tier), project `afitria-gateway`, root `backend-gateway/` (`api/index.ts` + `vercel.json`) |
| Hosting AI service | Vercel Python (Fluid Compute, Free Tier), project `afitria-ai`, root `ai-service/` (`app/main.py` + `vercel.json`) |
| Database | libSQL/SQLite; lokal `file:./data/app.db`, produksi Vercel memakai Turso (`DATABASE_URL` + `DATABASE_AUTH_TOKEN`, fallback warning ke `file:/tmp/app.db` bila belum diset) |
| Dokumentasi API | `backend-gateway/openapi.json` (v1.1.0, 6 endpoint), disajikan di `/api/v1/docs` (Gateway) dan `/docs` (FastAPI) |
| Tampilan utama v5 | Single-page React di `/` (`frontend/src/App.tsx`: Hero tersinkron `/stats`, Gallery Produk & Rekomendasi DS ber-filter + `#spesifikasi` 3 insight, Cara Pemesanan, Form Partai Besar 5 varian + UU PDP + Skor Lead, Footer Privasi, Pop-up Afitria AI) |
| Sumber angka toko & katalog | `data/products.csv` (49 kaos kaki, tanpa Hanger/Plastik/Manset) & `data/rekomendasi.json` disinkronkan lewat `npm run data:sync` |

## Keputusan & Status Terkini (Diperbarui 17 Desember 2026)

1. **Domain:** memakai domain gratis bawaan Vercel (`*.vercel.app`). Tidak membeli domain.
2. **Nomor WhatsApp pengelola:** dipakai **hanya** sebagai variabel lingkungan di hosting (`WA_NUMBER`, divalidasi 10–15 digit), **tidak pernah** masuk berkas repo. Kebocoran nomor di `docs/TEST-LOG.md` telah disensor; verifikasi `git grep` wajib 0 temuan. PII (nomor telepon, NIK 16 digit, email) di-masking sebelum diteruskan ke layanan AI maupun disimpan ke log (`services/privacy.ts`).
3. **Integrasi Gen AI (`AI_MODE=real`) & Data Science:**
   - Rekomendasi katalog DS (`data/rekomendasi.json`: 12 produk + 3 insight) sudah terpasang penuh melalui `GET /api/v1/recommendations` dan tampil di `ProductGallery` lengkap dengan filter kategori, rentang harga, bahan, ukuran, dan blok `#spesifikasi`.
   - Gateway sudah mendukung multi-intent (`tanya_produk` sebagai intent kedua tetap memanggil `/answer`), flag `handoff`/`clarify` dari `/answer` (kompatibel penuh dengan branch AE `feat/ae-structured-first-ai-routing`), dan preservasi intent saat `/answer` gagal.
4. **Deliverables Wajib Advisor & Main Quest FS:**
   - Pemberitahuan privasi UU PDP (Footer + Form), validasi wajib `consent: true` di FE + BE + DB (`consent_at`, `lead_score`, `lead_tier`), disclaimer permanen di pop-up Afitria AI, dan draft izin tertulis katalog (`docs/DRAFT-IZIN-KATALOG.md`) sudah tuntas.
   - Panduan Penggunaan UMKM tersedia dalam format PDF siap cetak (`docs/deliverables/Panduan Penggunaan Website Afitria Socks.pdf`).
5. **Video presentasi 10 menit:** Dikerjakan bersama seluruh tim sebagai bagian dari Final Deliverables Capstone Asah 2026 (tenggat 20 Desember 2026).

## Butir rubric yang sudah selesai

Decoupled Vite, Tailwind CSS, Axios, Joi, REST `/api/v1/*` (health, catalog, recommendations, stats,
assistant/query, leads/wholesale), app mockup (FigCraft), UI responsif WCAG AA (audit kontras penuh
latar terang & gelap), Git/GitHub, deploy free tier (Vercel), penyimpanan persistent + migrasi idempoten,
riwayat inferensi ter-masking, integrasi Gen AI lewat backend, permukaan data Data Science (`rekomendasi.json`
+ `/stats`), kontrak & dokumentasi API OpenAPI v1.1.0, panduan penggunaan UMKM (`docs/deliverables/Panduan Penggunaan Website Afitria Socks.pdf`),
dan draft izin tertulis katalog (`docs/DRAFT-IZIN-KATALOG.md`).

## Tradeoff yang disadari

- **Radix/Shadcn tidak diadopsi** (butir 5, Side Quest). Komponen aksesibel dibuat khusus dengan Tailwind CSS dan token warna WCAG AA di `frontend/src/styles/tokens.css` (`RAW_HEX=0`, `RAW_RGBA=0`, target sentuh ≥ 44px).
- **Tampilan v5 digabung penuh menjadi aplikasi React *single-page* di `/`** dan seluruh aset CSS/JS mati eks-preview (~336 kB) telah dihapus agar muatan halaman ringan di perangkat mobile.
