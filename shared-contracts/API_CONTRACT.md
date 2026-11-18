# API Contract — A26-CS195 MVP (v1)

Status: disepakati oleh FS, dipakai sebagai pegangan AE & DS. Tanggal: 17 November 2026.

Base URL (dev): `http://localhost:8080/api/v1`
Base URL (prod): `https://<gateway>.onrender.com/api/v1`
Auth: tidak ada auth dari klien. Gateway → layanan AI memakai header `X-API-Key` (hanya di server).

## GET /api/v1/health

Response 200:

```json
{ "status": "ok", "aiService": "up", "version": "1.0.0" }
```

`aiService`: `up` | `down` | `unknown` (unknown saat `AI_MODE=mock`).

## GET /api/v1/catalog

Response 200:

```json
{
  "updatedAt": "2026-11-17T13:00:00.000Z",
  "source": "https://shopee.co.id/afitria89",
  "items": [
    {
      "id": "1985155865",
      "name": "Afitria - 12 Pasang kaos kaki Jempol Muslimah Nylon ...",
      "variant": "muslimah",
      "priceIdr": 40000,
      "shopeeUrl": "https://shopee.co.id/...-i.132193950.1985155865",
      "sizeCm": null,
      "material": null,
      "confirmed": false
    }
  ],
  "variants": [
    { "id": "muslimah-polos", "label": "Muslimah dewasa — polos", "shopeeTab": "Perlusin Motif Dewasa" }
  ]
}
```

`confirmed: false` berarti spesifikasi detail belum dikonfirmasi PIC — UI wajib menampilkan "belum dikonfirmasi PIC", bukan angka tebakan.

## POST /api/v1/assistant/query

Request:

```json
{ "message": "string, 1..300 karakter" }
```

Response 200:

```json
{
  "intent": "tanya_produk",
  "confidence": 0.6,
  "reply": "Kaos kaki Afitria Socks berbahan nilon.",
  "action": "answer",
  "source": "template",
  "degraded": false,
  "links": { "shopee": "https://shopee.co.id/afitria89" }
}
```

- `intent`: `tanya_produk` | `beli_eceran` | `order_grosir` | `lainnya`
- `action`: `answer` | `shopee` | `form` | `decline`
- `source`: `rag` (jawaban dari layanan AI) | `template` (jawaban dari basis pengetahuan JSON)
- `degraded`: `true` kalau layanan AI gagal dan gateway memakai template

Gateway **tidak** mengembalikan 5xx saat layanan AI mati: jawaban turun ke `source: "template"` dan `degraded: true`. Kegagalan AI adalah kegagalan layanan AI, bukan kegagalan gateway.

Error 400 (validasi):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Pertanyaan belum valid.",
    "details": [{ "field": "message", "message": "Pertanyaan tidak boleh kosong." }]
  }
}
```

## POST /api/v1/leads/wholesale

Request:

```json
{ "name": "string 2..60", "variantId": "muslimah-polos", "dozens": 12 }
```

Response 201:

```json
{
  "orderRef": "AFT-20261117-4F2K",
  "waUrl": "https://wa.me/62XXXXXXXXXX?text=Halo%20Afitria%20Socks...",
  "previewText": "Halo Afitria Socks, saya ingin pesan partai besar.\n\nNama: Budi\nVarian: Muslimah dewasa — polos\nJumlah: 12 lusin\n\nMohon info ketersediaan dan estimasi pengiriman. Terima kasih."
}
```

Error:

- 400 `VALIDATION_ERROR` — `details[]` berisi `{field, message}` per field.
- 502 `WA_TARGET_UNCONFIGURED` — nomor pengelola belum di-set di server.

Nomor WhatsApp pengelola **tidak pernah** dikirim ke klien selain di dalam tautan `wa.me` yang dibuat server, dan tidak pernah masuk repositori.

## Layanan AI (milik AE, dipanggil gateway)

```http
POST {AI_SERVICE_URL}/predict-intent
Content-Type: application/json
X-API-Key: <AI_SERVICE_KEY>

{ "text": "bahan kaos kaki ini nilon?" }
→ { "intent": "tanya_produk", "confidence": 0.91 }
```

```http
POST {AI_SERVICE_URL}/answer
Content-Type: application/json
X-API-Key: <AI_SERVICE_KEY>

{ "question": "bahan kaos kaki ini nilon?" }
→ { "answer": "Kaos kaki Afitria Socks berbahan nilon.", "sources": ["etalase-shopee"] }
```

Kalau AE memilih satu endpoint gabungan (`/query`), cukup sesuaikan `backend-gateway/src/services/aiClient.ts`; kontrak publik di atas tidak berubah.

## Data untuk DS (bentuk yang dipakai frontend)

`frontend/src/data/rekomendasi.json`:

```json
{
  "generatedAt": "2026-12-01",
  "source": "Analisis katalog publik Shopee afitria89 oleh tim Data Science",
  "guide": [
    {
      "variant": "muslimah",
      "sizeLabel": "L (panjang ±34 cm)",
      "recommendFor": "Remaja–dewasa, sepatu 38–41",
      "basis": "Judul produk & deskripsi etalase"
    }
  ],
  "notes": ["Angka diambil dari deskripsi produk publik; kolom yang belum ada di etalase ditandai null."],
  "missing": ["ketebalan", "elastisitas"]
}
```
