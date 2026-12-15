# Kontrak API — tim Full-Stack, Gen AI, Data Science

Versi: 1.1.0 · Diperbarui 13 Desember 2026 · Sumber kebenaran mesin: `backend-gateway/openapi.json`
(dapat dicoba di `/api/v1/docs`).

Aturan yang mengikat ketiga tim:

1. Path selalu berawalan `/api/v1`.
2. Semua galat memakai bentuk `{ "error": { "code", "message", "details"? } }` — tidak ada galat
   berbentuk lain, tidak ada pesan mentah dari layanan internal yang diteruskan ke klien.
3. Kunci dan URL layanan internal **hanya** hidup di sisi server. Frontend tidak pernah memanggil
   layanan Gen AI secara langsung.
4. Perubahan yang memutus (menghapus field, mengganti nama, mengubah tipe) wajib naik versi path.

## 1. `GET /api/v1/health`

| | |
|---|---|
| Query | tidak ada |
| 200 | `{ "status": "ok", "aiService": "up" \| "down" \| "unknown", "version": "1.0.0" }` |
| Catatan | `aiService` bernilai `unknown` saat `AI_MODE=mock`; jangan dipakai untuk health check hosting (pakai `status`). |

## 2. `GET /api/v1/catalog`

| | |
|---|---|
| Query | tidak ada |
| 200 | `{ "updatedAt": ISO8601, "source": "https://shopee.co.id/afitria89", "items": [...], "variants": [...] }` |
| Item | `{ id, name, variant, priceIdr, shopeeUrl, confirmed }` |
| Varian | `{ id, label, shopeeTab }` |

## 3. `POST /api/v1/assistant/query`

**Ini satu-satunya titik sambung ke tim Gen AI.**

| | |
|---|---|
| Request | `{ "message": "string, 1–300 karakter" }` |
| 200 | `{ intent, intents, sub_intents, confidence, reply, action, source, degraded, links: { shopee, whatsapp? } }` |
| `intent` | `tanya_produk` \| `beli_eceran` \| `order_grosir` \| `lainnya` |
| `intents` | Daftar label intent untuk routing gateway; `intent` adalah label utama |
| `sub_intents` | Daftar intent terperinci hasil model, misalnya `payment_info` dan `tanya_product` |
| `action` | `answer` \| `shopee` \| `form` \| `decline` \| `clarify` (tombol cepat untuk pesan ambigu singkat) \| `handoff` (tombol WA admin & jam layanan untuk komplain/custom) |
| `source` | `rag` (jawaban dari layanan Gen AI) \| `template` (fallback gateway / guardrail) |
| `degraded` | `true` bila layanan Gen AI gagal/lambat/menjawab tidak valid |
| 400 | `VALIDATION_ERROR` |
| 429 | `RATE_LIMITED` (melebihi batas *rate-limit* per IP, disertai header `Retry-After`) |
| 500 | `INTERNAL` |
| 502 | `AI_UNAVAILABLE` — **hanya** bila fallback pun tidak bisa menyusun jawaban (jangan dipakai untuk kegagalan biasa; kegagalan biasa = `source: "template"`, `degraded: true`, HTTP 200) |

### Kontrak layanan Gen AI (yang dipanggil gateway)

Gateway memanggil dua endpoint di layanan AI dengan header autentikasi `X-API-Key`:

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

**2. Jawaban RAG** *(hanya dipanggil gateway bila `intent` = `tanya_produk`)*

```http
POST {AI_SERVICE_URL}/answer
X-API-Key: {AI_SERVICE_KEY}
Content-Type: application/json

{ "question": "bahan kaos kaki ini nilon?" }
```

Respons yang diharapkan (200):

```json
{
  "answer": "Kaos kaki Afitria Socks berbahan nilon.",
  "sources": [{ "id": "...", "title": "...", "url": "..." }],
  "grounded": true,
  "latency_ms": 1257
}
```

Yang **wajib** dilakukan gateway (sudah diimplementasikan): timeout `AI_TIMEOUT_MS` (default 2500 ms),
memetakan 5xx/timeout/JSON rusak/intent di luar 4 label kontrak ke fallback, dan tidak meneruskan `answer` kosong ke klien.

## 4. `POST /api/v1/leads/wholesale`

| | |
|---|---|
| Request | `{ "name": "2–60 karakter", "variantId": "id dari /catalog", "dozens": 1–500 }` |
| 201 | `{ orderRef, waUrl, previewText, leadScore: { score, tier: "Panas" \| "Hangat" \| "Dingin", reason } }` |
| 400 | `VALIDATION_ERROR` dengan `details[].field` |
| 502 | `WA_TARGET_UNCONFIGURED` (nomor pengelola belum diisi di env hosting) |

Penyimpanan: setiap permintaan yang valid menulis satu baris ke tabel `leads`
(`ref, name, variant_id, dozens, created_at`). Kegagalan menulis **tidak** boleh menggagalkan pesanan
— respons 201 tetap dikirim dan kegagalan dicatat di log server.

## 5. `GET /api/v1/stats`

Permukaan data untuk dasbor. Angka berasal dari `design/data/store-facts.json` (dihitung dari panen
etalase 8 November 2026), disalin ke gateway lewat `scripts/sync-store-facts.mjs`; tes menolak
bila salinan berbeda dari sumbernya.

| | |
|---|---|
| 200 | `{ store, metrics: [...], top: [...], generatedAt, harvestDate, source }` |
| Metrik | `{ key, label, value, display, note, source, verified }` — 13 `verified: true`, 3 `verified: false` |

Saat tim Data Science menyerahkan hasil analisisnya, isi `metrics` diganti dari berkas DS dan
`source` berubah mengikuti berkas itu. Bentuk respons tidak berubah, jadi frontend tidak perlu diubah.

## 6. Kebutuhan dari tim Data Science

| Kebutuhan | Bentuk | Dipakai di |
|---|---|---|
| Hasil analisis/permukaan dasbor | satu berkas JSON dengan angka bisnis + `generatedAt` + `source` | `GET /api/v1/stats` (FS menyediakan endpoint; sampai berkas DS siap, isinya angka etalase yang sudah terverifikasi) |
| Definisi metrik | satu baris per metrik: nama, rumus, satuan | label di UI supaya angka tidak ditafsirkan salah |

## Status persetujuan

| Tim | Nama | Disetujui | Tanggal |
|---|---|---|---|
| Full-Stack | Arizal Shaktiantoro | ✅ (penyusun) | 2026-11-18 |
| Gen AI | | ⏳ menunggu | |
| Data Science | | ⏳ menunggu | |

Kolom persetujuan **tidak boleh** diisi oleh FS atas nama tim lain.
