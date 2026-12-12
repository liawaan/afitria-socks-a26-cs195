# Sisa pekerjaan FS dan keputusannya

Sumber kewajiban: `Asah_2026_Capstone_Playbook.md` baris 279–291 (Main Quest FS) dan 336–359
(Side Quest FS).

## Keputusan teknis

| Keputusan | Nilai |
|---|---|
| Hosting frontend | Vercel (Free Tier), project `afitria-socks`, branch `main`, root `frontend/` |
| Hosting gateway | Vercel (Fluid Compute, Free Tier), project `afitria-gateway`, root `backend-gateway/` (`api/index.ts` + `vercel.json`) |
| Hosting AI service | Vercel Python (Fluid Compute, Free Tier), project `afitria-ai`, root `ai-service/` (`app/main.py` + `vercel.json`) |
| Database | libSQL/SQLite; lokal `file:./data/app.db`, serverless Vercel `file:/tmp/app.db` (opsional Turso `libsql://…`) |
| Dokumentasi API | `backend-gateway/openapi.json`, disajikan di `/api/v1/docs` (Gateway) dan `/docs` (FastAPI) |
| Tampilan utama v5 | Single-page React di `/` (`frontend/src/App.tsx`: Hero, Gallery Produk, Cara Pemesanan, Form Partai Besar, Footer, Pop-up Afitria AI) |
| Sumber angka toko | `design/data/store-facts.json` disalin ke gateway lewat skrip + tes kesamaan |

## Keputusan & Status Terkini (Diperbarui 13 Desember 2026)

1. **Domain:** memakai domain gratis bawaan Vercel (`*.vercel.app`). Tidak membeli domain.
2. **Nomor WhatsApp pengelola:** dipakai, tetapi **hanya** sebagai variabel lingkungan di hosting
   (`WA_NUMBER`), **tidak pernah** masuk berkas repo. `.env.example` tetap berisi placeholder
   `6281XXXXXXXXX`; verifikasi `git grep` wajib bersih. Nomor telepon di input user/log juga di-masking otomatis (`services/privacy.ts`).
3. **Integrasi Gen AI (`AI_MODE=real`) & Data Science:** Layanan AI (`afitria-ai`) sudah terintegrasi penuh dengan `afitria-gateway` dan lulus uji online Vercel (`docs/TEST-LOG.md` Bagian 9). Rekomendasi katalog DS (`rekomendasi.json`) sedang dalam tahap finalisasi untuk dipasang pada tampilan web.
4. **Video presentasi 10 menit:** **Wajib** dikerjakan bersama seluruh tim sebagai bagian dari Final Deliverables Capstone Asah 2026 (tenggat 20 Desember 2026).

## Butir rubric yang sudah selesai (jangan dikerjakan ulang)

Decoupled Vite, Tailwind, Axios, Joi, REST `/api/v1/*` (catalog, assistant/query, leads/wholesale,
health), app mockup (FigCraft), UI responsif (v5: gate PASS, ritme 1·1·1·1·1·1), Git/GitHub
(PR #1), panduan penggunaan PDF.

## Butir yang ditutup oleh pekerjaan ini

Deploy ke free tier (3, 18), penyimpanan persistent (7), riwayat inferensi (9), integrasi Gen AI
lewat backend (10), permukaan dasbor Data Science (11), kontrak API (17), dokumentasi API (19).

## Tradeoff yang disadari

- **Radix/Shadcn tidak diadopsi** (butir 5, Side Quest). Komponen aksesibel dibuat khusus dengan Tailwind CSS dan token warna WCAG AA di `frontend/src/styles/tokens.css` (`RAW_HEX=0`).
- **Tampilan v5 telah digabung penuh menjadi aplikasi React *single-page* di `/`** (rute statis lama `/profil/` telah dihapus agar alur pengguna lebih ringkas di perangkat mobile).
