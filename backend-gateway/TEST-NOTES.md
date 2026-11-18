# TEST-NOTES — backend-gateway Phase 1 (Tasks 1.1–1.7)

Tanggal eksekusi: 2026-11-17 (WIB). Host: Windows 11, shell git-bash, Node v26 / npm 12, vitest 2.1.9, supertest 7.
Tidak ada perintah `git` yang dijalankan (parent yang commit). File di luar `backend-gateway/**` tidak disentuh.

## Ringkasan hasil tes

| File tes | Lulus | Gagal |
|---|---|---|
| tests/catalog.test.ts (baseline Task 0.7, ikut suite penuh) | 3 | 0 |
| tests/whatsapp.test.ts | 3 | 0 |
| tests/leads.test.ts | 8 | 0 |
| tests/assistant.test.ts | 6 | 0 |
| tests/health-catalog.test.ts | 3 | 0 |
| **Total (5 file)** | **23** | **0** |

`npm run build` (tsc) exit 0; `dist/data/catalog.json` ada. Smoke test HTTP terhadap server hasil build: semua respons sesuai harapan plan (detail di bawah).

## Perintah & output apa adanya

### Verifikasi Task 1.0 (sudah dikerjakan parent; diverifikasi ulang setelah `config.ts` dibuat)

```
$ npm run build
BUILD_EXIT=0
$ ls dist/data/catalog.json
dist/data/catalog.json
```

### Task 1.1 — config.ts, types.ts, data/knowledge.json

Tidak ada tes pada task ini. Ketiga file dibuat sesuai plan; kompilasi diverifikasi oleh `npm run build` di atas (exit 0).

### Task 1.2 — services/whatsapp.ts (TDD)

RED (tes ditulis lebih dulu):

```
$ npx vitest run tests/whatsapp.test.ts
FAIL  tests/whatsapp.test.ts
Error: Failed to load url ../src/services/whatsapp (resolved id: ../src/services/whatsapp) ... Does the file exist?
 Test Files  1 failed (1)
      Tests  no tests
```

GREEN (setelah implementasi):

```
$ npx vitest run tests/whatsapp.test.ts
✓ tests/whatsapp.test.ts (3 tests)
 Test Files  1 passed (1)
      Tests  3 passed (3)
```

### Task 1.3 — routes/leads.ts + schemas/lead.ts + app.ts minimal (TDD)

RED pertama (tes ditulis lebih dulu, `../src/app` belum ada):

```
$ npx vitest run tests/leads.test.ts
 Test Files  1 failed (1)
      Tests  no tests
```

RED kedua — implementasi **literal** dari plan (lihat Deviasi #1):

```
$ npx vitest run tests/leads.test.ts
× POST /api/v1/leads/wholesale > returns 201 with a wa.me link and the message preview
  → expected 500 to be 201
 Test Files  1 failed (1)
      Tests  1 failed | 7 passed (8)
```

GREEN setelah perbaikan satu token `deps.rand()` → `deps.rand`:

```
$ npx vitest run tests/leads.test.ts
✓ tests/leads.test.ts (8 tests)
 Test Files  1 passed (1)
      Tests  8 passed (8)
```

### Task 1.4 — assistant (knowledge.ts, aiClient.ts, query.ts, assistant.ts) + mount di app.ts (TDD)

RED:

```
$ npx vitest run tests/assistant.test.ts
 Test Files  1 failed (1)
      Tests  6 failed (6)
```

GREEN:

```
$ npx vitest run tests/assistant.test.ts
✓ tests/assistant.test.ts (6 tests)
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

### Task 1.5 — routes/health.ts + routes/catalog.ts + mount (TDD)

RED:

```
$ npx vitest run tests/health-catalog.test.ts
 Test Files  1 failed (1)
      Tests  3 failed (3)
```

GREEN:

```
$ npx vitest run tests/health-catalog.test.ts
✓ tests/health-catalog.test.ts (3 tests)
 Test Files  1 passed (1)
      Tests  3 passed (3)
```

### Task 1.6 — routes/index.ts + app.ts final (CORS, 404, error handler) + server.ts

Suite penuh:

```
$ npm test
✓ tests/whatsapp.test.ts (3 tests)
✓ tests/catalog.test.ts (3 tests)
✓ tests/health-catalog.test.ts (3 tests)
✓ tests/assistant.test.ts (6 tests)
✓ tests/leads.test.ts (8 tests)

 Test Files  5 passed (5)
      Tests  23 passed (23)
```

Build:

```
$ npm run build
BUILD_EXIT=0
```

### Task 1.7 — Smoke test HTTP (server hasil build, port 8080)

Server dijalankan dengan `node dist/server.js` (ekuivalen opsi plan `npm run build && npm start`; dipilih agar prosesnya tunggal dan mudah dihentikan).

```
--- health
{"status":"ok","aiService":"unknown","version":"1.0.0"}
HTTP 200
--- assistant
{"intent":"tanya_produk","confidence":0.6,"reply":"Kaos kaki Afitria Socks berbahan nilon.","action":"answer","source":"template","degraded":false,"links":{"shopee":"https://shopee.co.id/afitria89"}}
HTTP 200
--- leads dozens=0
{"error":{"code":"VALIDATION_ERROR","message":"Data yang dikirim belum lengkap atau tidak valid.","details":[{"field":"dozens","message":"Jumlah lusin minimal 1."}]}}
HTTP 400
--- leads dozens=12
{"orderRef":"AFT-20261117-777W","waUrl":"https://wa.me/6281?text=Halo%20Afitria%20Socks%2C%20saya%20ingin%20pesan%20partai%20besar.%0A%0ANama%3A%20Budi%0AVarian%3A%20Motif%20anak%0AJumlah%3A%2012%20lusin%0A%0AMohon%20info%20ketersediaan%20dan%20estimasi%20pengiriman.%20Terima%20kasih.","previewText":"Halo Afitria Socks, saya ingin pesan partai besar.\n\nNama: Budi\nVarian: Motif anak\nJumlah: 12 lusin\n\nMohon info ketersediaan dan estimasi pengiriman. Terima kasih."}
HTTP 201
--- catalog
47 items 3 variants
--- 404
{"error":{"code":"NOT_FOUND","message":"Endpoint tidak ditemukan."}}
HTTP 404
```

Mematikan server:

```
$ taskkill /F /PID 33800
SUCCESS: The process with PID 33800 has been terminated.
$ netstat -ano | grep ':8080' | grep -i listening || echo 'port 8080 free'
port 8080 free
```

## Deviasi dari plan

1. **`src/routes/leads.ts` — bug di teks plan (diperbaiki minimal).** Plan menulis `orderRef(deps.now(), deps.rand())`, padahal `orderRef(now, rand: () => number)` dan `Deps.rand` bertipe `() => number`; `tests/whatsapp.test.ts` juga memanggil `orderRef(new Date(...), () => 0.5)`. Dengan salinan literal: `tsc` menolak (`Argument of type 'number' is not assignable to parameter of type '() => number'`, terlihat di LSP) dan tes 201 gagal `expected 500 to be 201` karena saat runtime `TypeError: rand is not a function` (diverifikasi: `node -e "... orderRef(new Date(...), 0.5) ..."` → `TypeError: rand is not a function`). Perbaikan: kirim referensi fungsinya, `orderRef(deps.now(), deps.rand)` — satu token, tanpa mengubah arsitektur. Setelah itu 8/8 tes leads lulus.
2. **Handler 404 JSON ditambahkan di Task 1.5, bukan menunggu Task 1.6.** `tests/health-catalog.test.ts` memuat tes `unknown route` yang mengharapkan envelope `NOT_FOUND`, sedangkan plan menaruh handler 404 di `app.ts` final (Task 1.6). Agar task 1.5 bisa mencapai `3 passed` sesuai plan, handler 404 dengan kode identik ditambahkan pada versi app Task 1.5; Task 1.6 kemudian mengganti `app.ts` dengan versi final (CORS + `apiRouter` + 404 + error handler) seperti tertulis di plan.
3. **Jumlah tes assistant: 6, bukan 7.** Plan memperkirakan `7 passed`; file tes berisi 6 tes (1 + 3 parameterized + 1 + 1). Aktual: `6 passed`. Plan sendiri mencatat "the exact number matters less than 0 failed".
4. **Jumlah suite penuh: 5 file / 23 tes, bukan "4 file / 21 tes".** `tests/catalog.test.ts` (3 tes, baseline Task 0.7 parent) ikut dijalankan `npm test`, dan assistant 6 (bukan 7) → 3+3+8+6+3 = 23. Semua lulus, 0 gagal.
5. **Smoke test memakai `node dist/server.js`, bukan `npm run dev`.** Plan memberi opsi `npm run dev &` atau `npm run build && npm start`; dipilih hasil build agar proses tunggal dan bersih saat dihentikan. Nomor di `waUrl` tampil `6281` karena `backend-gateway/.env` lokal masih berisi placeholder `WA_NUMBER=6281XXXXXXXXX` dan `buildWhatsAppUrl` membuang semua non-digit — nomor asli hanya diisi di `.env`/Render, tidak pernah ditulis ke file repo.
6. **Catatan tooling (bukan kode):** di git-bash host ini `taskkill //F //PID <pid>` gagal (`ERROR: Invalid argument/option - '//F'`); dipakai `taskkill /F /PID <pid>`.
