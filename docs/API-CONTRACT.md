# Kontrak API — tim Full-Stack, Gen AI, Data Science

Versi: 1.1.0 · Diperbarui 17 Desember 2026 · Sumber kebenaran mesin: `backend-gateway/openapi.json`
(dapat dicoba di `/api/v1/docs`).

Aturan yang mengikat ketiga tim:

1. Path selalu berawalan `/api/v1`.
2. Semua galat memakai bentuk `{ "error": { "code", "message", "details"? } }` — tidak ada galat
   berbentuk lain, tidak ada pesan mentah dari layanan internal yang diteruskan ke klien.
3. Kunci dan URL layanan internal **hanya** hidup di sisi server. Frontend tidak pernah memanggil
   layanan Gen AI secara langsung.
4. Nomor telepon, NIK 16 digit, dan email pada input chat otomatis disamarkan (*masking*) sebelum
   diteruskan ke layanan AI maupun disimpan ke log server (UU PDP No. 27/2022).
5. Perubahan yang memutus (menghapus field, mengganti nama, mengubah tipe) wajib naik versi path.

## 1. `GET /api/v1/health`

| | |
|---|---|
| Query | tidak ada |
| 200 | `{ "status": "ok", "aiService": "up" \| "down" \| "unknown", "version": "1.1.0" }` |
| Catatan | `aiService` bernilai `unknown` saat `AI_MODE=mock`; jangan dipakai untuk health check hosting (pakai `status`). |

## 2. `GET /api/v1/catalog`

| | |
|---|---|
| Query | tidak ada |
| 200 | `{ "updatedAt": ISO8601, "source": "https://shopee.co.id/afitria89", "items": [...], "variants": [...] }` |
| Item | `{ id, name, variant, priceIdr, shopeeUrl, sizeCm, material, confirmed }` — 49 produk khusus kaos kaki dari `data/products.csv` |
| Varian | 5 varian formulir grosir (`muslimah-polos`, `muslimah-motif`, `anak-motif`, `sekolah-pe`, `pria-kantoran`) dalam bentuk `{ id, label, shopeeTab }` |

## 3. `GET /api/v1/recommendations`

Menyajikan 12 produk rekomendasi kurasi beserta 3 insight katalog dari tim Data Science (`data/rekomendasi.json`, disinkronkan lewat `npm run data:sync`).

| | |
|---|---|
| Query | tidak ada |
| 200 | `{ "generatedAt": "2026-12-07", "source": "Katalog publik Shopee Afitria Socks", "insights": [...], "recommendations": [...] }` |
| Insight | `{ title, description }` |
| Recommendation | `{ id, name, category, badge, material, size_info, price, rating, sold, reason, shopee_url, image, images }` |

## 4. `POST /api/v1/assistant/query`

**Ini satu-satunya titik sambung ke tim Gen AI.**

| | |
|---|---|
| Request | `{ "message": "string, 1–300 karakter" }` (`additionalProperties: false`) |
| 200 | `{ intent, intents, sub_intents, confidence, reply, action, source, degraded, links: { shopee, whatsapp? } }` |
| `intent` | `tanya_produk` \| `beli_eceran` \| `order_grosir` \| `lainnya` |
| `intents` | Daftar label intent untuk routing gateway (tanpa duplikat); `intent` adalah label utama |
| `sub_intents` | Daftar intent terperinci hasil model, misalnya `payment_info`, `tanya_product`, `complain_return` |
| `action` | `answer` \| `shopee` \| `form` \| `decline` \| `clarify` (tombol cepat untuk pesan ambigu/klarifikasi) \| `handoff` (tombol WA admin & jam layanan untuk komplain/custom/gap) |
| `source` | `rag` (jawaban terverifikasi dari `/answer` Gen AI) \| `template` (template gateway / guardrail / fallback) |
| `degraded` | `true` bila layanan Gen AI gagal/lambat/menjawab tidak valid sehingga gateway jatuh ke basis pengetahuan lokal |
| 400 | `VALIDATION_ERROR` atau `INVALID_JSON` |
| 413 | `PAYLOAD_TOO_LARGE` (body > 16 KB) |
| 429 | `RATE_LIMITED` (melebihi batas *rate-limit* per IP, disertai header `Retry-After`) |
| 500 | `INTERNAL` |

### Kontrak layanan Gen AI (yang dipanggil gateway)

Gateway memanggil dua endpoint di layanan AI dengan header autentikasi `X-API-Key` setelah input melewati *masking PII*:

**1. Klasifikasi intent**

```http
POST {AI_SERVICE_URL}/predict-intent
X-API-Key: {AI_SERVICE_KEY}
Content-Type: application/json

{ "text": "bahan kaos kaki ini nilon?" }
```

Respons yang diharapkan (200):

```json
{
  "intent": "tanya_produk",
  "intents": ["tanya_produk"],
  "sub_intents": ["payment_info", "tanya_product"],
  "confidence": 0.91
}
```

Respons `/answer` juga dapat menyertakan `handoff: true` bila bantuan manusia diperlukan
atau `clarify: true` bila model meminta identifikasi produk/varian yang lebih jelas. Gateway
mengubah flag tersebut menjadi action `handoff`/`clarify`; tautan dukungan berasal dari
konfigurasi gateway, bukan dari AI Service. `grounded: false` tanpa `clarify: true` juga
diperlakukan sebagai handoff untuk kompatibilitas dengan layanan AI versi lama.

Nilai `intent` yang dikembalikan ke gateway **wajib** salah satu dari 4 label kontrak:
`tanya_produk` | `beli_eceran` | `order_grosir` | `lainnya`.
`intents` berisi label routing yang sama; `sub_intents` mempertahankan label rinci multi-intent
dari model tanpa mengubah pilihan `intent` utama.

**2. Jawaban RAG** *(dipanggil gateway setiap kali `intents` memuat `tanya_produk`, termasuk pada multi-intent)*

```http
POST {AI_SERVICE_URL}/answer
X-API-Key: {AI_SERVICE_KEY}
Content-Type: application/json

{ "question": "bahan kaos kaki ini nilon?", "sub_intent": "tanya_product" }
```

Respons yang diharapkan (200):

```json
{
  "answer": "Kaos kaki Afitria Socks berbahan Nilon dan Spandex.",
  "sources": [{ "id": "...", "title": "...", "url": "..." }],
  "grounded": true,
  "latency_ms": 1257
}
```

Respons `/answer` juga dapat menyertakan `handoff: true` bila bantuan manusia diperlukan
atau `clarify: true` bila model meminta identifikasi produk/varian yang lebih jelas. Gateway
mengubah flag tersebut (serta `sub_intents` `complain_return`/`cancel_order`) menjadi action
`handoff`/`clarify`; tautan dukungan berasal dari konfigurasi gateway, bukan dari AI Service.
`grounded: false` tanpa `clarify: true` juga diperlakukan sebagai handoff.

Yang **wajib** dilakukan gateway (sudah diimplementasikan): timeout `AI_TIMEOUT_MS` (default 2500 ms),
mempertahankan hasil intent valid jika `/answer` gagal lalu turun ke `knowledge.json` (`degraded: true`),
dan tidak meneruskan `answer` kosong ke klien.

## 5. `POST /api/v1/leads/wholesale`

| | |
|---|---|
| Request | `{ "name": "2–60 karakter (1 baris)", "variantId": "id dari /catalog", "dozens": 1–500, "consent": true }` (`additionalProperties: false`) |
| 201 | `{ orderRef, waUrl, previewText, leadScore: { score, tier: "Panas" \| "Hangat" \| "Dingin", reason } }` |
| 400 | `VALIDATION_ERROR` (termasuk jika `consent` bukan `true` atau `name` memuat baris baru) atau `INVALID_JSON` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 429 | `RATE_LIMITED` (disertai header `Retry-After`) |
| 502 | `WA_TARGET_UNCONFIGURED` (nomor pengelola belum diisi atau tidak valid 10–15 digit di env hosting) |

Penyimpanan: setiap permintaan yang valid menulis satu baris ke tabel `leads`
(`ref, name, variant_id, dozens, lead_score, lead_tier, consent_at, created_at`). Kegagalan menulis
**tidak** boleh menggagalkan pesanan — respons 201 tetap dikirim dan kegagalan dicatat di log server.

## 6. `GET /api/v1/stats`

Permukaan data statistik toko khusus kaos kaki. Angka dihitung dari `data/products.csv` melalui
`scripts/sync-store-facts.mjs` ke `design/data/store-facts.json` dan `backend-gateway/src/data/store-facts.json`;
tes menolak bila salinan berbeda dari sumbernya.

| | |
|---|---|
| 200 | `{ store, metrics: [...], top: [...], generatedAt, harvestDate, source }` |
| Metrik | 12 metrik terverifikasi (`verified: true`, 49 produk kaos kaki, 71.158+ terjual, Rp6.120–Rp120.000, Top 5 kaos kaki); metrik `unverified` disembunyikan secara default |

## Status persetujuan

| Tim | Nama | Disetujui | Tanggal |
|---|---|---|---|
| Full-Stack | Arizal Shaktiantoro | ✅ (penyusun & audit v1.1.0) | 2026-12-17 |
| Gen AI | | ⏳ menunggu | |
| Data Science | | ⏳ menunggu | |

Kolom persetujuan **tidak boleh** diisi oleh FS atas nama tim lain.
