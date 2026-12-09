# Sisa pekerjaan FS dan keputusannya

Sumber kewajiban: `Asah_2026_Capstone_Playbook.md` baris 279–291 (Main Quest FS) dan 336–359
(Side Quest FS).

## Keputusan teknis

| Keputusan | Nilai |
|---|---|
| Hosting frontend | Cloudflare Pages, project `afitria-socks`, branch `main`, domain gratis `*.pages.dev` |
| Hosting gateway | Render free tier, service `afitria-gateway`, root `backend-gateway/` |
| Database | libSQL/Turso; lokal `file:./data/app.db`, produksi `libsql://…` |
| Dokumentasi API | `backend-gateway/openapi.json`, disajikan di `/api/v1/docs` |
| Halaman profil v5 | `/profil/` dari `frontend/public/profil/` |
| Sumber angka dasbor | `design/data/store-facts.json` disalin ke gateway lewat skrip + tes kesamaan |

## Keputusan pemilik (18 November 2026)

1. **Domain:** pakai yang gratis (`afitria-socks.pages.dev`). Tidak membeli domain.
2. **Nomor WhatsApp pengelola:** dipakai, tetapi **hanya** sebagai variabel lingkungan di hosting
   (`WA_NUMBER`), **tidak pernah** masuk berkas repo. `.env.example` tetap berisi placeholder
   `6281XXXXXXXXX`; verifikasi V13 wajib tidak menemukan nomor asli di `git grep`.
3. **Gen AI dan Data Science belum menyerahkan layanan/berkas:** aplikasi berjalan dengan
   `AI_MODE=mock` dan dasbor memakai angka etalase yang sudah terverifikasi. Pelabelan sumber
   datanya wajib terlihat di UI dan di README — tidak boleh diklaim sebagai keluaran model.
4. **Video presentasi 10 menit:** dilewati atas keputusan pemilik.

## Butir rubric yang sudah selesai (jangan dikerjakan ulang)

Decoupled Vite, Tailwind, Axios, Joi, REST `/api/v1/*` (catalog, assistant/query, leads/wholesale,
health), app mockup (FigCraft), UI responsif (v5: gate PASS, ritme 1·1·1·1·1·1), Git/GitHub
(PR #1), panduan penggunaan PDF.

## Butir yang ditutup oleh pekerjaan ini

Deploy ke free tier (3, 18), penyimpanan persistent (7), riwayat inferensi (9), integrasi Gen AI
lewat backend (10), permukaan dasbor Data Science (11), kontrak API (17), dokumentasi API (19).

## Tradeoff yang disadari

- **Radix/Shadcn tidak diadopsi** (butir 5, Side Quest). Mengganti primitif form berarti menulis
  ulang 30 tes frontend untuk nilai rubric yang kecil. Dicatat sebagai tradeoff, bukan kelalaian.
- **Halaman v5 tidak diporting ke React.** Disajikan statis di `/profil/`; porting akan
  menduplikasi copy sampai `frontend/src/content/copy.ts` menjadi satu-satunya sumber teks.
