# Catatan Pengujian — A26-CS195 (MVP Afitria Socks)

Aturan: kolom **hasil** hanya diisi setelah perintah benar-benar dijalankan, apa adanya (bukan prediksi). Baris tanpa hasil = belum diuji.

Lingkungan uji: Windows, Node v26.12.1 / npm 12.0.2, Chromium (BrowserOS neo), gateway `node dist/server.js` di :8080, frontend Vite dev di :5173.

## 1. Unit & kontrak (otomatis)

| Tanggal | Fitur | Skenario | Alat | Hasil | Status | PJ |
|---|---|---|---|---|---|---|
| 2026-11-17 | Katalog (data) | 47 item unik, harga > 0, tautan hanya ke toko resmi, ≥3 varian grosir | `cd backend-gateway && npx vitest run tests/catalog.test.ts` | `3 passed` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: katalog tersaji | 47 item + 3 varian lewat `GET /api/v1/catalog`; route tak dikenal → 404 JSON | `npm test` (supertest, `tests/health-catalog.test.ts`) | `3 passed`; curl `47 items` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: routing WhatsApp | pesan berisi nama/varian/lusin; `wa.me` ter-encode; nomor non-digit dibuang | `npm test` (`tests/whatsapp.test.ts`) | `3 passed`; curl 201 `AFT-20261117-7DWW`, `wa.me/6281?text=Halo%20Afitria...` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: validasi formulir | nama kosong/1 huruf, lusin 0/negatif/1,5/huruf/501, varian tak dikenal → 400 + `details[field]` | `npm test` (`tests/leads.test.ts`) | `8 passed`; curl lusin 0 → 400 `{"field":"dozens","message":"Jumlah lusin minimal 1."}` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: asisten | tanya produk / beli eceran / order grosir / lainnya; AI gagal → `degraded:true` | `npm test` (`tests/assistant.test.ts`) | `16 passed` (termasuk 10 pertanyaan luar konteks) | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: seluruh suite | 5 berkas uji | `npm test` | `Test Files 5 passed (5)`, `Tests 33 passed (33)`, 0 gagal | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gateway: build produksi | `tsc -p tsconfig.json` + JSON ikut ter-emit | `npm run build` | exit 0, `dist/data/catalog.json` ada | LULUS | Rafdi & Arizal |
| 2026-11-17 | Frontend: logika & komponen | filter/pencarian, format `Rp 40.000`, validasi form, state mesin chat, render komponen | `cd frontend && npx vitest run` | `Test Files 5 passed (5)`, `Tests 30 passed (30)` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Frontend: tipe & build | `tsc --noEmit`, `tsc -b`, `vite build` | lihat kolom alat | tsc exit 0; `built in 425ms`, CSS 12.98 kB, JS 245.19 kB | LULUS | Rafdi & Arizal |

## 2. Uji fungsional manual (ponsel & desktop)

| Tanggal | Fitur | Skenario | Perangkat/jaringan | Hasil | Status | PJ |
|---|---|---|---|---|---|---|
| 2026-11-17 | Halaman & katalog responsif | 320/375/414/768/1280 px (CDP emulation) | Chromium desktop | `scrollWidth <= innerWidth` di semua lebar (320=320, 375=375, 414=414, 768=753, 1280=1265) | LULUS | Rafdi & Arizal |
| 2026-11-17 | Target sentuh | hitung elemen interaktif < 44 px pada tiap lebar | Chromium desktop | 0 elemen < 44 px di kelima lebar | LULUS | Rafdi & Arizal |
| 2026-11-17 | Keyboard | 12x Tab dengan key event asli (CDP) | Chromium desktop | fokus berpindah skip-link → wordmark → CTA header → 2 CTA hero → 5 tautan daftar isi → pencarian katalog → chip filter; outline 1.6 px terlihat di setiap perhentian | LULUS | Rafdi & Arizal |
| 2026-11-17 | Katalog termuat dari gateway | 47 produk + tautan Shopee per produk | Chromium (`localhost:5173`) | 49 tautan `shopee.co.id` (47 produk + 2 CTA) | LULUS | Rafdi & Arizal |
| 2026-11-17 | Widget asisten: tanya produk | "bahannya nilon ya?" | Chromium | balasan `Kaos kaki Afitria Socks berbahan nilon.` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Widget asisten: eceran | "saya mau beli 2 pasang" | Chromium | CTA `https://shopee.co.id/afitria89` muncul | LULUS | Rafdi & Arizal |
| 2026-11-17 | Widget asisten: grosir | "saya mau pesan 20 lusin" | Chromium | tombol `Isi formulir partai besar` muncul | LULUS | Rafdi & Arizal |
| 2026-11-17 | Form: data salah | nama terisi, lusin `0` | Chromium | pesan `Jumlah lusin harus angka 1 sampai 500.`; `window.open` tidak terpanggil | LULUS | Rafdi & Arizal |
| 2026-11-17 | Form: jalan bahagia | nama `Budi Santoso`, varian `anak-motif`, lusin `12` | Chromium | pratinjau `Nama: Budi Santoso` + `Jumlah: 12 lusin`; `window.open` menerima `https://wa.me/6281?text=Halo%20Afitria...` | LULUS (nomor placeholder) | Rafdi & Arizal |
| 2026-11-17 | CORS dev | origin `127.0.0.1:5173` vs allowlist `localhost` | Chromium | GAGAL pada percobaan pertama (katalog tidak termuat); diperbaiki dengan menambah `http://127.0.0.1:5173` ke `ALLOWED_ORIGINS`, lalu LULUS | LULUS setelah perbaikan | Rafdi & Arizal |
| 2026-12-13 | Fallback salin pesan | klik tombol "Salin pesan" pada pratinjau form partai besar | Android (Chrome) | teks pratinjau pesan berhasil tersalin ke clipboard | LULUS | Rafdi & Arizal |
| 2026-12-13 | Alur utama di ponsel fisik (layanan publik Vercel) | buka web publik Vercel, uji Afitria AI, form partai besar, salin pesan, & direct WhatsApp | Android (Chrome, jaringan publik) | Afitria AI merespons lancar, tombol salin pesan bekerja, dan redirect ke WhatsApp terbuka normal | LULUS | Rafdi & Arizal |

## 3. Indikator terukur (Playbook)

| Tanggal | Indikator | Cara ukur | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-11-17 | 10 pertanyaan di luar konteks ditolak sopan (Gateway) | 10 kalimat (cuaca, resep, tiket kereta, bioskop, kurs dolar, servis motor, lowongan kerja, hasil bola, NPWP, IELTS) via `POST /assistant/query` | 10/10 → `intent: lainnya`, `action: decline`. Catatan: sebelum penjaga `OUT_OF_DOMAIN`, "harga tiket kereta" salah kelas (tanya_produk) = 9/10; sudah diperbaiki + tes regresi | LULUS | Rafdi & Arizal |
| 2026-11-17 | Waktu respons < 3 detik (baseline template) | 5 pertanyaan, `curl -w '%{time_total}'` | 0.0157 s / 0.0017 s / 0.0013 s / 0.0014 s / 0.0013 s | LULUS (baseline mock, bukan klaim RAG) | Rafdi & Arizal |
| 2026-12-02 | >=80% skenario pertanyaan terjawab sesuai konteks (RAG nyata) | `python ai-service/eval/run_eval.py --delay 4.5` pada 46 soal draf (`22 spec`, `5 gap`, `9 casual`, `10 out_of_scope`), lihat `docs/RAG-EVAL.md` | `spec` 20/22 (90,9%), `gap` 5/5 (100%), `casual` 9/9 (100%), `out_of_scope` 10/10 (100% ditolak sopan). Catatan: set uji masih status `draft`, menunggu konfirmasi final PIC UMKM | LULUS (set uji draf) | Philip & Komang |
| 2026-12-02 | Waktu respons < 3 detik pada mode RAG nyata | 46 pertanyaan pada `POST /answer` (`gemini-3.5-flash-lite` + FAISS, `RAG_TIMEOUT_S=2.2`), lihat `docs/RAG-EVAL.md` | p50 `984 ms`, p95 `1.366 ms`, maks `2.215 ms` (HTTP 200: p50 `980 ms`, p95 `1.235 ms`, maks `1.385 ms`) | LULUS | Philip & Komang |

## 4. Gerbang mutu desain

| Tanggal | Gerbang | Hasil | Status | PJ |
|---|---|---|---|---|
| 2026-11-17 | Pemeriksaan mutu desain (58-gate) | `58 / 58 clean` (gate 1..57 + 38a), lihat `docs/DESIGN.md` bagian 8 | LULUS | Rafdi & Arizal |
| 2026-11-17 | Gerbang mutu pengiriman (Delivery Gate) | semua item PASS; R-35 (browser) ditutup dengan bukti bagian 2 - `docs/DESIGN.md` bagian 9 | LULUS | Rafdi & Arizal |
| 2026-11-17 | Kontras warna (v1) | `contrast-check.py`: ink/paper 16.36:1, muted 7.81:1, accent 5.88:1, danger 7.51:1 | LULUS | Rafdi & Arizal |
| 2026-11-17 | Kebocoran rahasia | `git grep -nIE "6281[0-9]{6,}|AIza|sk-[A-Za-z0-9]{10,}"` tidak ada hasil; `.env` di-ignore di `.gitignore:69` | LULUS | Rafdi & Arizal |
| 2026-11-17 | Token warna | grep hex/rgb/oklch di `frontend/src/**/*.ts(x)` di luar `tokens.css` kosong | LULUS | Rafdi & Arizal |
| 2026-12-09 | Audit Mutu UI & Kode (UI Single-Page v5) | Kontras WCAG AA diperbaiki (Opsi A): `--p-action` `#7D5C3E`/putih `6.05:1`, `--p-shopee` `#c93b1f`/putih `5.09:1`, `--p-accent` `#BB9471`/gelap `7.15:1`, `--p-ink`/putih `19.80:1`, `--p-muted`/putih `8.86:1`; `RAW_HEX_COUNT=0` di `index.css` & seluruh `.tsx`; 0 kebocoran rahasia | LULUS | Rafdi & Arizal |

## 5. Akses publik

| Tanggal | Skenario | Hasil | Status | PJ |
|---|---|---|---|---|
| 2026-12-13 | `GET /api/v1/health` pada URL produksi Vercel (`afitria-gateway` ↔ `afitria-ai`) | `HTTP 200` (`614 ms`), `status: ok`, `aiService: up` | LULUS | Rafdi & Arizal |
| 2026-12-13 | Uji performa bertingkat & 5 pengguna bersamaan pada URL produksi Vercel (`scripts/perf-test.mjs`) | Non-LLM `6/6 OK` (`p50=374 ms`, `p95=674 ms`); RAG+LLM `5/5 OK` (`p50=1198 ms`, `p95=1542 ms`, `degraded=0`); 5 user serentak `5/5 OK` (`wall=1933 ms`, `max=1932 ms`) | LULUS | Rafdi & Arizal |
| 2026-12-13 | Buka web publik dari ponsel fisik | Android (Chrome): tampilan responsif, chat Afitria AI, form partai besar + salin pesan, & direct WhatsApp berjalan normal | LULUS | Rafdi & Arizal |


## 6. Halaman v5 — profil & popularitas toko (18 November 2026)

Semua perintah dijalankan dari akar repositori dengan Chrome Edge sebagai mesin ukur
(`CHROME_PATH` diarahkan ke `msedge.exe`). Angka di bawah adalah keluaran apa adanya.

| Tanggal | Skenario | Perintah | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-11-18 | Fakta toko dari 47 listing | `python design/tools/test_store_facts.py` | `6/6 PASS` (61.514 unit, 5.126 paket, top-5 10.000/7.000/7.000/5.000/5.000) | LULUS | Rafdi & Arizal |
| 2026-11-18 | Tidak ada angka tulis tangan di HTML | `node design/tools/inject-facts.mjs` lalu `node design/tools/check-page.mjs` | `13 fakta terverifikasi, 3 penanda unverified`; `PASS check-page` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Gate kit (61 pemeriksaan) | `node <kit>/scripts/gate.mjs e.html` | `GATE: PASS` — 0 FAIL, 11 WARN non-blocking | LULUS | Rafdi & Arizal |
| 2026-11-18 | Konsistensi lintas lebar | `node <kit>/scripts/consistency.mjs e.html --widths 1440,1024,820,768,390` | total **2 FAIL / 23 WARN**; 1440/1024/768 = 0 FAIL; 820 hero `empty-area`, 390 footer lewat 31 px | LULUS dengan catatan | Rafdi & Arizal |
| 2026-11-18 | Bahasa dan CTA | `node <kit>/scripts/copy-lint.mjs e.html --kind service` | `e.html (336 words) 0 FAIL, 0 WARN` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Tata letak 5 ukuran | `node <kit>/assets/layout/check.mjs --url e.html --sizes 1440x900,1024x768,820x1180,768x1024,390x844` | tanpa temuan; tiap bagian 900 px satu layar penuh | LULUS | Rafdi & Arizal |
| 2026-11-18 | Beban halaman | `node <kit>/scripts/perf.mjs e.html` | `0 FAIL`; transfer 403,1 KiB, 20 permintaan, gambar 245,3 KiB (3 berkas) | LULUS | Rafdi & Arizal |
| 2026-11-18 | Ritme bagian | `node <kit>/scripts/shoot.mjs --url e.html --w 1440` dan `--w 390` | `heights 1 1 1 1 1 1` pada kedua lebar | LULUS | Rafdi & Arizal |
| 2026-11-18 | Audit mutu desain & kode | Daftar periksa mutu internal (40 aturan) | Hard Gate bersih; 3 penahan Delivery Gate ditutup di `7c24d3b` | LULUS dengan catatan | Rafdi & Arizal |
| 2026-12-13 | Buka halaman dari ponsel sungguhan | Android (Chrome) pada deploy publik Vercel | Tampilan responsif, chat Afitria AI, form partai besar & direct WA berjalan normal (lihat Bagian 5) | LULUS | Rafdi & Arizal |
| 2026-12-17 | Audit bundel & responsivitas lokal | `npm run build` + uji browser 1440×900 & 390×844 | Aset CSS/JS mati (~336 kB) dihapus; CSS produksi `5.45 kB` gzip; 0 overflow horizontal di 390px (lihat Bagian 10) | LULUS | Arizal |

Catatan: dua FAIL konsistensi (hero 820 px terisi 42%, footer 390 px kelebihan 31 px) sengaja
dibiarkan dan didokumentasikan di `docs/design/V5-STATUS.md`, bukan dihilangkan dari laporan.


## 7. Persistensi, dokumentasi API, dasbor, dan halaman /profil/ (18 November 2026)

| Tanggal | Skenario | Perintah | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-11-18 | Gateway: seluruh tes | `cd backend-gateway && npx vitest run` | `Test Files 10 passed (10)`, `Tests 59 passed (59)` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Frontend: seluruh tes | `cd frontend && npx vitest run` | `Test Files 7 passed (7)`, `Tests 34 passed (34)` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Build gateway | `cd backend-gateway && npm run build` | `tsc` tanpa galat | LULUS | Rafdi & Arizal |
| 2026-11-18 | Build frontend | `cd frontend && npm run build` | `built in 472ms`; `dist/profil/index.html` ada | LULUS | Rafdi & Arizal |
| 2026-11-18 | Pesanan grosir tersimpan | `POST /api/v1/leads/wholesale` lalu baca tabel `leads` | 1 baris: `ref, name, variant_id, dozens, created_at` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Pesanan tidak hilang saat database mati | `tests/persistence.test.ts` (DATABASE_URL diarahkan ke drive tak ada) | 201 + `waUrl`; kegagalan dicatat di log server | LULUS | Rafdi & Arizal |
| 2026-11-18 | Riwayat inferensi tersimpan | `POST /api/v1/assistant/query` lalu `assistantStats()` | `total 1`, `byIntent.tanya_produk 1` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Kontrak API dapat dicoba | `GET /api/v1/openapi.json`, `GET /api/v1/docs/` | `200`; 5 path terdokumentasi | LULUS | Rafdi & Arizal |
| 2026-11-18 | Angka toko dari API | `GET /api/v1/stats` | 13 metrik `verified: true` + 3 `false`, sumber `design/data/store-facts.json` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Halaman profil di dalam aplikasi | `npm run build`, lalu buka `/profil/` | `200`; isi identik byte per byte dengan `docs/design/previews/e.html` | LULUS | Rafdi & Arizal |
| 2026-11-18 | Layanan AI gagal/lambat/rusak | `tests/aiClient.test.ts` (17 tes) | semuanya jatuh ke fallback katalog, `degraded: true`, tanpa membocorkan kunci | LULUS | Rafdi & Arizal |
| 2026-12-13 | Deploy 3 layanan di Vercel (`afitria-ai`, `afitria-gateway`, `afitria-socks`) | `node backend-gateway/scripts/perf-test.mjs <url-vercel>` | `HTTP 200` (`614 ms`), `aiService=up`; Non-LLM `p50=374 ms`, RAG+LLM `p50=1198 ms`, 5 user serentak `5/5 OK` (lihat Bagian 5 & 9) | LULUS | Rafdi & Arizal |
| 2026-12-13 | Swagger UI (`/api/v1/docs/`) | buka `/api/v1/docs/` & `Try it out` → `Execute` | diperbaiki memakai CDN `swagger-ui-dist@5` agar tampil penuh di Vercel serverless; terverifikasi `200 OK` & `tests/openapi.test.ts` (`2 passed`) | LULUS | Rafdi & Arizal |
### 7.1 Bukti dari server yang benar-benar berjalan (18 November 2026, port 8099)

Server dijalankan dari `dist/` hasil build dengan database sementara di
`cache/scratch/smoke/app.db`, lalu endpoint ditembak satu per satu:

| Panggilan | Keluaran apa adanya |
|---|---|
| `GET /api/v1/health` | `{"status":"ok","aiService":"unknown","version":"1.0.0"}` |
| `GET /api/v1/stats` | 13 metrik `verified: true`, 3 `false`, `source: design/data/store-facts.json` |
| `GET /api/v1/docs/` | `200` |
| `GET /api/v1/openapi.json` | 5 path terdokumentasi |
| `POST /api/v1/leads/wholesale` | `201 {"orderRef":"AFT-20261118-QPCW","waUrl":"https://wa.me/6281XXXXXXXXX?text=…"}` *(nomor WA disensor)* |
| `POST /api/v1/assistant/query` | `200 {"intent":"tanya_produk","confidence":0.6,"reply":"…","source":"template"}` |
| `GET /api/v1/tidak-ada` | `404` |
| isi tabel `leads` | `AFT-20261118-QPCW/Uji Asap/muslimah-polos/3`, `AFT-20261118-AENU/Uji Kedua/anak-motif/5` |
| isi tabel `assistant_logs` | 2 baris: pertanyaan, intent, `source=template`, `degraded=0` |

Catatan jujur: percobaan pertama `/stats` menjawab `404` karena proses server lama masih memegang
port 8099 dan build-nya belum memuat rute itu. Setelah proses lama dimatikan dan server dijalankan
dari build terbaru, `/stats` menjawab benar. Ini justru alasan smoke test dijalankan, bukan
sekadar percaya pada hasil build.

## 8. Pengujian UI Single-Page & Audit Mutu Kode (9 Desember 2026)

Setelah penggabungan desain v5 menjadi aplikasi single-page di `/` (Hero + metrik `.hero-metrics`, Gallery Produk 4 kolom, Cara Pemesanan eceran & lusinan, Form Pesan Lusinan, Footer operasional, dan pop-up melayang Afitria AI), dijalankan verifikasi ulang dan **Audit Mutu UI & Kode**:

| Tanggal | Skenario | Perintah | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-12-09 | Audit warna & token CSS | `Select-String` hex pada `frontend/src/index.css`, `App.tsx`, `components/*.tsx` | `RAW_HEX_COUNT=0` (seluruh warna dipusatkan di `frontend/src/styles/tokens.css`) | LULUS | Rafdi & Arizal |
| 2026-12-09 | Rasio kontras WCAG AA | Perhitungan luminansi WCAG 2.1 (Node.js) | `--p-action` `#7D5C3E`/putih `6.05:1`, `--p-shopee` `#c93b1f`/putih `5.09:1`, `--p-accent` `#BB9471`/gelap `7.15:1`, `--p-ink`/putih `19.80:1`, `--p-muted`/putih `8.86:1` (semua ≥ 4.5:1) | LULUS | Rafdi & Arizal |
| 2026-12-09 | Kebocoran rahasia | `git grep -nIE "AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{10,}"` | 0 temuan | LULUS | Rafdi & Arizal |
| 2026-12-09 | Frontend: unit & komponen | `cd frontend && npx vitest run` | `Test Files 5 passed (5)`, `Tests 29 passed (29)` | LULUS | Rafdi & Arizal |
| 2026-12-09 | Frontend: tipe & build produksi | `cd frontend && npm run build` (`tsc -b && vite build`) | `built in 3.40s`, CSS `22.93 kB` (gzip `5.57 kB`), JS `256.69 kB` (gzip `78.34 kB`) | LULUS | Rafdi & Arizal |
| 2026-12-09 | Gateway: keamanan HTTP & rate-limit | `cd backend-gateway && npx vitest run tests/security.test.ts && npm run build` | `2 passed` (`X-Powered-By` nonaktif, `nosniff`/`DENY`/`no-referrer` aktif, `429 RATE_LIMITED` + `Retry-After` bekerja); `tsc` exit 0 | LULUS | Rafdi & Arizal |

## 9. Uji Performa Layanan Online Vercel & Fitur Pasca-Mentoring (13 Desember 2026)

Pengujian dijalankan langsung terhadap layanan produksi di Vercel (`afitria-gateway` ↔ `afitria-ai`) menggunakan `backend-gateway/scripts/perf-test.mjs`, serta pengujian unit untuk fitur keamanan/privasi/skor lead/jalur klarifikasi:

| Tanggal | Skenario | Perintah / Alat | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-12-13 | Masking nomor telepon, anti-prompt-injection, & jalur clarify/handoff | `cd backend-gateway && npx vitest run tests/security.test.ts && npm run build` | `5 passed` (header keamanan, rate-limit 429, masking nomor HP, blokir prompt injection, jalur `clarify` & `handoff`); `tsc` exit 0 | LULUS | Rafdi & Arizal |
| 2026-12-13 | Skor Lead Grosir (`Panas`/`Hangat`/`Dingin`) & kotak persetujuan UU PDP | `cd backend-gateway && npx vitest run tests/whatsapp.test.ts tests/leads.test.ts` & `cd frontend && npm run build` | Gateway `11 passed`; Frontend `RAW_HEX=0`, `vite build` lulus dalam `1.80s` | LULUS | Rafdi & Arizal |
| 2026-12-13 | Online Health Check (`afitria-gateway` → `afitria-ai` Vercel) | `node backend-gateway/scripts/perf-test.mjs <url-vercel>` | `HTTP 200` (`614 ms`), `aiService=up` | LULUS | Rafdi & Arizal |
| 2026-12-13 | Latensi online jalur Non-LLM (6 skenario) | `perf-test.mjs` pada URL produksi Vercel | `6/6 OK`, `p50=374 ms`, `p95=674 ms`, `max=674 ms` (target Advisor < 1.000 ms) | LULUS | Rafdi & Arizal |
| 2026-12-13 | Latensi online jalur RAG + LLM (5 skenario) | `perf-test.mjs` pada URL produksi Vercel | `5/5 OK`, `p50=1198 ms`, `p95=1542 ms`, `max=1542 ms`, `degraded=0` (target Advisor p50 ~2–3 dtk, p95 < 6 dtk) | LULUS | Rafdi & Arizal |
| 2026-12-13 | Beban 5 pengguna bersamaan (*concurrency*) | `perf-test.mjs` (`Promise.all` 5 request serentak) | `5/5 OK`, `wall=1933 ms`, `p50=1877 ms`, `max=1932 ms`, 0 error & `degraded=false` | LULUS | Rafdi & Arizal |

## 10. Audit & Perbaikan Final Full-Stack Pra-Submisi (17 Desember 2026, branch `fix/fs-audit-final`)

Audit menyeluruh dilakukan pada lapisan Full-Stack (`backend-gateway/`, `frontend/`, sinkronisasi `data/`, dan `docs/`) sebelum tenggat final deliverables 20 Desember 2026:

| Tanggal | Skenario | Perintah / Alat | Hasil | Status | PJ |
|---|---|---|---|---|---|
| 2026-12-17 | Sinkronisasi data DS bersih khusus kaos kaki | `cd backend-gateway && npm run data:sync` | `catalog.json`: **49 item kaos kaki** (0 Hanger/Plastik/Manset, 0 nama korup) & **5 varian grosir**; `store-facts.json`: `71.158+` terjual, 0 path lokal; `recommendations.json` & `src/data/openapi.json` tersinkron | LULUS | Arizal |
| 2026-12-17 | Backend Gateway: unit, keamanan, UU PDP, multi-intent, & build | `cd backend-gateway && npm test && npm run build` + `tsc --noEmit api/index.ts` | **`11 passed (11)`**, **`91 passed (91)`** (termasuk `scoreWholesaleLead` 3 tier, wajib `consent: true`, masking PII sebelum AI tanpa merusak rentang harga Rupiah, blokir newline injection WA, `400/413/502`, multi-intent + `handoff`/`clarify` & non-handoff static AE, lintas-OS DB fallback); `tsc` exit 0 | LULUS | Arizal |
| 2026-12-17 | Frontend: oxlint, Vitest, & strict TypeScript build | `cd frontend && npm run lint && npm test && npm run build` | `oxlint`: **0 warning, 0 error**; Vitest: **`4 passed (4)`**, **`28 passed (28)`** (filter kategori DS, `#spesifikasi` 3 insight, blokir consent, badge `Panas` + `reason`, disclaimer AI, 1-klik chip, `clarify`/`handoff`, `429`); `tsc -b` (`strict: true`) & Vite built in `374 ms` (CSS `5.45 kB` gzip) | LULUS | Arizal |
| 2026-12-17 | Audit kontras WCAG 2.1 AA penuh & kebersihan token | Perhitungan luminansi Node.js + `Select-String` | **11/11 pasangan LULUS ≥ 4.5:1** (`--p-accent-text` `#7D5C3E`/putih `6.05:1`, `--p-danger` `#B42318`/putih `6.57:1` & `#fafafa` `6.30:1`, `--p-accent` `#BB9471`/gelap `7.15:1`); `RAW_HEX=0` & `RAW_RGBA=0` di luar `tokens.css` | LULUS | Arizal |
| 2026-12-17 | Pemindaian kebocoran rahasia & nomor WA | `git grep -nIE "AIza[0-9A-Za-z_-]{20,}\|sk-[A-Za-z0-9]{10,}\|628[1-9][0-9]{7,}"` | **0 temuan** (nomor WA di Bagian 7.1 & contoh di `render.yaml` sudah disensor) | LULUS | Arizal |
| 2026-12-17 | Uji end-to-end browser lokal (Desktop `1440×900` & Mobile `390×844`) | Built `dist/server.js` (`:8080`) + `vite preview` (`:5173`) | Hero sinkron (`71.158+`, `49`, `4,9 / 5`), filter `Anak` (3 produk + `Rp9.000`), blok `#spesifikasi` (3 insight), Form Grosir blokir tanpa consent → `201` `Panas (Skor 7)` + reason, Afitria AI disclaimer + 1-klik chip + `Hubungi Admin` + `Escape`, Footer privasi UU PDP, Swagger UI 6 endpoint, **0 console error**, **0 overflow mobile** | LULUS | Arizal |
| 2026-12-17 | Deliverable dokumen UMKM & izin tertulis | `docs/PANDUAN-UMKM.md` + `docs/PANDUAN-UMKM.pdf` + `docs/DRAFT-IZIN-KATALOG.md` | PDF 3 halaman (`126,9 kB`) terverifikasi visual terbaca rapi; draft izin tertulis PIC `afitria89` lengkap | LULUS | Arizal |
| *Pasca-merge* | Cold Start Drill produksi Vercel | `node backend-gateway/scripts/perf-test.mjs https://<gateway>.vercel.app --cold-start` | Script `--cold-start` siap dijalankan segera setelah PR `fix/fs-audit-final` di-merge dan ter-deploy ke Vercel | SIAP UJI | Rafdi & Arizal |
| 2026-12-18 | Revisi akhir tata letak & ringkasan UI (`App.tsx`, `ProductGallery.tsx`, `index.css`, `base.css`) | `cd frontend && npm run lint && npm test && npm run build` | Sub-page penuh per layar PC dengan ruang tepi kiri-kanan responsif, ringkasan galeri diringkas menjadi sumber & tanggal pembaruan, privasi dipusatkan di Form Partai Besar; `oxlint` 0 warning, **`28/28 passed`**, build lulus | LULUS | Rafdi |
| 2026-12-19 | Verifikasi akhir lintas 3 layanan pasca PR #9 (*Structured-First L0–L4* + `number_verifier`) & PR #10 DS | `backend-gateway: npm test`, `frontend: npm test`, `ai-service: python -m pytest -q` | Gateway **`91/91 passed`**, Frontend **`28/28 passed`**, AI Service **`69/69 passed`** → **Total `188/188` tes otomatis lulus (100%)** | LULUS | Seluruh Tim |
