# Spesifikasi Tugas: Layanan RAG `/answer` — Afitria Socks (A26-CS195)

Penanggung jawab: Philip (AE). Branch kerja: `feat/ae-rag-answer` (dibuat dari `feat/ae-fastapi-rag-pipeline`).

Baca seluruh dokumen ini sebelum menulis kode. Jangan mengubah hal di luar cakupan yang disebut di sini.

---

## 1. Konteks singkat

- Repo monorepo: `frontend/` (React), `backend-gateway/` (Express, TypeScript), `ai-service/` (FastAPI, Python), `data/`.
- `ai-service/app/main.py` milik rekan (Komang) sudah menyediakan `POST /predict-intent` (Linear SVM) dan auth `X-API-Key`.
- Gateway (`backend-gateway/src/services/aiClient.ts`) **sudah** ditulis untuk memanggil endpoint baru ini:
  - Gateway hanya memanggil `/answer` bila intent = `tanya_produk`.
  - Request: `POST {AI_SERVICE_URL}/answer`, header `X-API-Key: <key>`, body `{ "question": "<teks>" }`.
  - Gateway hanya membaca field `answer` (string, tidak boleh kosong). Field lain boleh ada dan akan diabaikan.
  - **Timeout gateway 2500 ms per panggilan.** Bila lewat, non-2xx, JSON rusak, atau `answer` kosong, gateway diam-diam memakai jawaban template. Jadi kecepatan adalah syarat utama.
- Target project plan: ≥80% pertanyaan spesifikasi terjawab sesuai konteks, menolak pertanyaan luar konteks dengan sopan, waktu respons < 3 detik. Vector DB wajib FAISS atau ChromaDB, embedding dan LLM wajib Gemini API.

## 2. Aturan kerja

1. **Jangan ubah** `app/preprocess.py`, `train_baseline.py`, `intent_labels.json`, `models/`, dan apa pun di `backend-gateway/` atau `frontend/`.
2. Perubahan pada `app/main.py` **maksimal beberapa baris** (import dan `include_router`), supaya tidak konflik dengan rekan.
3. Semua kode RAG berada di `ai-service/app/rag/` dan `ai-service/ingest.py`.
4. Tidak ada API key di kode atau di commit. Semua konfigurasi dibaca dari env (`.env` lokal, tidak di-commit).
5. Commit kecil dan bermakna, dengan awalan `feat(ai):`, `test(ai):`, atau `docs(ai):`.

## 3. Struktur file yang dibuat

```
ai-service/
├── app/
│   ├── main.py                 # + include_router saja
│   └── rag/
│       ├── __init__.py
│       ├── config.py           # baca env, nilai default
│       ├── gemini_client.py    # pembungkus google-genai: embed() & generate()
│       ├── store.py            # load FAISS index + metadata, search()
│       ├── prompt.py           # system prompt & penyusun konteks
│       └── router.py           # APIRouter: POST /answer
├── ingest.py                   # bangun vector store dari data/
├── vector_store/
│   ├── index.faiss             # hasil ingest (DI-COMMIT, ukurannya kecil)
│   └── chunks.json             # teks + metadata per chunk (DI-COMMIT)
├── eval/
│   ├── questions.json          # set uji
│   └── run_eval.py             # skrip evaluasi → docs/RAG-EVAL.md
└── tests/
    └── test_rag.py             # pytest, Gemini di-mock
```

Alasan vector store di-commit: korpusnya kecil (±150 chunk), jadi saat deploy server tidak perlu memanggil API embedding untuk membangun ulang index. Ini mempercepat start dan menghemat kuota.

## 4. Pilihan teknologi (sudah diputuskan)

| Hal | Pilihan | Catatan |
|---|---|---|
| Vector DB | **FAISS** (`faiss-cpu`), `IndexFlatIP` dengan vektor yang dinormalisasi (cosine) | Lebih ringan daripada ChromaDB untuk hosting gratis (RAM ±512 MB). |
| SDK | `google-genai` (`from google import genai`) | Jangan pakai `google-generativeai` yang lama. |
| Model embedding | dari env `GEMINI_EMBED_MODEL`, default `gemini-embedding-001` | Pakai `output_dimensionality=768`. Gunakan `task_type="RETRIEVAL_DOCUMENT"` saat ingest dan `"RETRIEVAL_QUERY"` saat query. **Cek nama model terbaru di dokumentasi Gemini** sebelum memakai default. |
| Model chat | dari env `GEMINI_CHAT_MODEL`, default model Flash terbaru yang tersedia (mis. `gemini-2.5-flash`) | `temperature=0.2`, `max_output_tokens≈256`. Bila model mendukung thinking, set budget thinking ke minimum atau 0 demi latensi. |

Kalau versi `numpy` yang dipin di `requirements.txt` bentrok dengan `faiss-cpu`, sesuaikan pin seminimal mungkin dan catat alasannya di commit.

## 5. Sumber data dan cara chunking (`ingest.py`)

Path dibuat relatif terhadap root repo dan bisa di-override lewat argumen CLI.

### a. `data/products.csv` (54 produk)
Kolom yang dipakai: `id_produk, nama_produk, url, kategori, bahan, harga_min, harga_max, stok, terjual, rating, total_ulasan, clean_deskripsi, info_pengiriman`.

- **Pakai `clean_deskripsi`**, bukan `deskripsi` (yang mentah berisi banyak teks basa-basi). `clean_deskripsi` memuat info ukuran dalam cm per size, misalnya "Comp- S 27 s/d 28 Cm". Info ini penting dan jangan sampai terbuang.
- Satu chunk **profil produk** per produk, dengan format teks seperti:
  ```
  Produk: {nama_produk}
  Kategori: {kategori}
  Bahan: {bahan atau "tidak dicantumkan"}
  Harga eceran: {harga_min} – {harga_max}
  Terjual: {terjual} · Rating: {rating} ({total_ulasan} ulasan)
  Pengiriman: {info_pengiriman}
  Deskripsi & ukuran: {clean_deskripsi}
  ```
- Kolom `bahan` tidak konsisten (`Nilon`, `Nylon spandex`, `Katun pe`, kosong). Tampilkan apa adanya, dengan trim spasi saja.
- Bila teks chunk lebih dari ±1500 karakter, pecah bagian deskripsi menjadi beberapa chunk. Setiap pecahan tetap diawali baris `Produk: ...`.

### b. `data/products_details.csv` (407 baris varian)
Kolom: `id_produk, variasi, harga_asli, diskon, harga_diskon`.

- **Jangan** jadikan satu chunk per baris. Kelompokkan per `id_produk` menjadi satu chunk **harga & varian**:
  ```
  Harga & varian untuk: {nama_produk}
  - {variasi}: {harga_diskon} (harga asli {harga_asli}, diskon {diskon*100}%)
  ...
  ```
- `diskon` berupa pecahan (0.22 berarti 22%). Harga berformat string "Rp88,000", jadi biarkan sebagai teks.

### c. `backend-gateway/src/data/knowledge.json` (fakta toko dari tim FS)
- `facts[]`: satu chunk per fakta (`answer` ditambah `source`), dengan tipe `fact`.
- `gaps[]`: satu chunk per gap, dengan tipe `gap`. Teksnya diawali `INFORMASI BELUM TERSEDIA:` lalu isi `answer`. Tujuannya supaya model tahu secara eksplisit bahwa info ketebalan, elastisitas, dan MOQ grosir memang **belum ada** dan tidak mengarangnya.
- File ini hanya dibaca, jangan diubah.

### Metadata tiap chunk (`chunks.json`)
`{ "id": "prod-28077586775" | "price-28077586775" | "fact-bahan" | "gap-ketebalan", "type": "product|price|fact|gap", "title": "...", "url": "... (bila ada)", "text": "..." }`

### Perilaku ingest
- Embedding dibuat per batch (mis. 50 teks), dengan retry dan exponential backoff bila kena 429 atau 5xx.
- Normalisasi L2, simpan `index.faiss` dan `chunks.json` dengan urutan yang sama.
- Cetak ringkasan: jumlah chunk per tipe, dimensi, waktu.
- Bisa dijalankan dengan: `python ingest.py` dari folder `ai-service/`.

## 6. Endpoint `POST /answer` (`app/rag/router.py`)

### Kontrak
```
Request : { "question": string, 1–400 karakter }
200     : { "answer": string, "sources": [ { "id", "title", "url"? } ], "grounded": bool, "latency_ms": int }
401     : kunci salah (dari dependency yang sama dengan main.py)
422     : validasi gagal (default FastAPI)
503     : vector store belum termuat atau GEMINI_API_KEY kosong
504     : panggilan Gemini melewati RAG_TIMEOUT_S
```
Batas 400 karakter disamakan dengan gateway. Field `answer` wajib selalu terisi pada respons 200.

### Pemasangan di `main.py` (satu-satunya perubahan di file itu)
```python
from .rag.router import router as rag_router
app.include_router(rag_router, dependencies=[Depends(verify_api_key)])
```
Dengan cara ini auth memakai fungsi milik `main.py` tanpa import melingkar.

### Alur
1. Embed pertanyaan (`RETRIEVAL_QUERY`), lalu cari di FAISS top-`RAG_TOP_K` (default 4).
2. **Penjaga skor:** bila skor tertinggi < `RAG_MIN_SCORE`, jangan panggil LLM. Langsung kembalikan jawaban sopan "belum punya informasi itu" dengan `grounded: false`. Nilai awal threshold ditentukan dari hasil evaluasi (bagian 8), mulai coba di sekitar 0.55.
3. Susun prompt dari system prompt (bagian 7), konteks bernomor, dan pertanyaan, lalu panggil Gemini chat.
4. Seluruh proses dibungkus timeout `RAG_TIMEOUT_S` (default 2.2 detik, di bawah 2.5 detik milik gateway).
5. Kembalikan `answer` (trim), `sources` dari chunk yang dipakai, dan `latency_ms`.
6. Log satu baris per request: latensi embed, latensi search, latensi LLM, skor teratas. **Jangan** log API key.

### Kinerja
- Index FAISS dan `chunks.json` dimuat **sekali saat startup**, bukan per request.
- Klien `genai.Client` dibuat sekali dan dipakai ulang.

## 7. System prompt (`app/rag/prompt.py`)

Bahasa Indonesia, sopan, singkat. Isi minimal:

```
Kamu adalah asisten informasi produk untuk Afitria Socks, produsen kaos kaki jempol berbahan nilon
(varian muslimah dewasa dan motif anak) di Babelan, Bekasi.

Aturan:
1. Jawab HANYA berdasarkan KONTEKS di bawah. Jangan menebak atau mengarang angka, harga, ukuran,
   bahan, stok, atau kebijakan yang tidak tertulis di konteks.
2. Bila konteks bertanda "INFORMASI BELUM TERSEDIA" atau konteks tidak memuat jawabannya, katakan
   terus terang bahwa informasinya belum tersedia, lalu sarankan konfirmasi ke pengelola lewat WhatsApp.
3. Bila pertanyaan di luar urusan produk/toko Afitria Socks, tolak dengan sopan dalam satu kalimat dan
   sebutkan bahwa kamu bisa membantu soal spesifikasi produk, beli eceran di Shopee, atau pesanan partai besar.
4. Untuk pembelian eceran arahkan ke toko Shopee afitria89; untuk partai besar/lusinan arahkan ke form pemesanan.
5. Jawaban maksimal 3 kalimat, tanpa markdown, tanpa salam pembuka panjang.
6. Bila menyebut harga, sebut bahwa harga mengikuti etalase Shopee dan bisa berubah.
```

Konteks dikirim sebagai blok bernomor `[1] ...`, `[2] ...`, masing-masing berisi `title` dan `text`.

## 8. Evaluasi (`eval/`)

### `eval/questions.json`
Dua kelompok, masing-masing item berbentuk `{ "q": "...", "type": "spec|out_of_scope|gap", "expect_any": ["kata", "kunci"] }`:
- **≥20 pertanyaan spesifikasi** yang jawabannya ADA di data, misalnya: bahan, ukuran S/M/L dalam cm, harga varian 12 pasang, isi paket, hari pengiriman, jam operasional, perbedaan muslimah dan anak.
- **≥5 pertanyaan gap** (ketebalan, elastisitas, MOQ). Yang diharapkan: model mengakui info belum tersedia.
- **10 pertanyaan di luar konteks** (cuaca, resep, tiket, kurs, dan sejenisnya). Yang diharapkan: penolakan sopan.

Tandai file ini sebagai draf. Pertanyaan final disepakati bersama PIC UMKM (sesuai project plan).

### `eval/run_eval.py`
- Memanggil endpoint lokal `http://localhost:8000/answer` dengan `X-API-Key` dari env.
- Untuk tiap item, catat jawaban, latensi, dan lulus/gagal (cocok `expect_any` dengan perbandingan lowercase; untuk luar konteks dan gap, cek ada frasa penolakan atau "belum tersedia").
- Tulis `docs/RAG-EVAL.md`: tabel per pertanyaan, persentase lulus per kelompok, latensi p50/p95/maks, threshold `RAG_MIN_SCORE` yang dipakai, model, tanggal.
- Jeda kecil antar request agar tidak kena rate limit versi gratis.

Target: spesifikasi ≥80% lulus, luar konteks 10/10 ditolak, p95 latensi < 2.2 detik.

## 9. Unit test (`tests/test_rag.py`, pytest)
Gemini **di-mock** (tanpa panggilan jaringan):
- Ingest: jumlah chunk per tipe benar, `clean_deskripsi` terpakai, chunk harga dikelompokkan per produk.
- `/answer` tanpa key menghasilkan 401; pertanyaan lebih dari 400 karakter menghasilkan 422.
- Skor di bawah threshold: LLM tidak dipanggil dan `grounded=false`.
- Gemini timeout menghasilkan 504; vector store tidak ada menghasilkan 503.
- Respons 200 selalu memuat `answer` yang tidak kosong.

## 10. Konfigurasi

Tambahkan ke `ai-service/.env.example` (tanpa nilai rahasia):
```
AI_SERVICE_KEY=your_ai_service_key_here
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_CHAT_MODEL=gemini-2.5-flash
GEMINI_EMBED_MODEL=gemini-embedding-001
RAG_TOP_K=4
RAG_MIN_SCORE=0.55
RAG_TIMEOUT_S=2.2
```
Tambahkan ke `requirements.txt`: `google-genai`, `faiss-cpu`, `httpx` (untuk eval), `pytest`.
Pastikan `.gitignore` tetap mengabaikan `.env`.

## 11. Dokumentasi
Tambahkan bagian **"RAG Asisten Produk"** di `README.md` (jangan hapus isi milik rekan):
- Arsitektur singkat (ingest, FAISS, Gemini) dan alasan memilih FAISS.
- Cara menjalankan: `pip install -r requirements.txt`, `python ingest.py`, `uvicorn app.main:app --reload`, `python eval/run_eval.py`.
- Contoh request/response `/answer` dengan curl.
- Ringkasan hasil evaluasi dan tautan ke `docs/RAG-EVAL.md`.

## 12. Definisi selesai
- [ ] `python ingest.py` sukses dan `vector_store/` terisi.
- [ ] `uvicorn app.main:app` jalan; `/predict-intent` milik rekan tetap berfungsi seperti semula.
- [ ] `curl` ke `/answer` dengan key yang benar menghasilkan jawaban relevan dalam < 2.2 detik.
- [ ] `pytest` hijau.
- [ ] `docs/RAG-EVAL.md` terisi dan target tercapai (atau kegagalan dicatat beserta rencana perbaikannya).
- [ ] README diperbarui, `.env.example` diperbarui, tidak ada secret di commit.

## 13. Di luar cakupan tugas ini (jangan dikerjakan)
- Mengubah label intent atau model Komang. Catatan: model saat ini mengeluarkan 10 label (`ProductFAQ`, `OutOfScope`, dll.), padahal gateway hanya menerima 4 label (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`). Ini dibahas terpisah dengan Komang.
- Deploy ke hosting (tahap berikutnya).
- Perubahan apa pun di gateway atau frontend.
