# Afitria Socks — Web Profil, Katalog Interaktif & Asisten Produk AI (MVP)

**Capstone Project Asah 2026 (Dicoding & GoTo) — Tim A26-CS195**

Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi.

## Latar Belakang & Solusi
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual.

Aplikasi ini menyelesaikan masalah tersebut melalui satu alur terpadu:
1. **Profil Produsen & Katalog Produk:** Menampilkan informasi pabrik langsung tangan pertama, galeri produk, serta rekomendasi spesifikasi produk hasil olahan tim Data Science.
2. **Widget Asisten Informasi Produk (Afitria AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* kontrak (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG).
3. **Pemilahan & Routing Pembeli Otomatis:**
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`.
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur.

## Arsitektur & Pembagian Modul
- `/frontend` — Antarmuka web single-page responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), security headers, rate-limit, masking nomor telepon, generator routing WhatsApp + skor lead grosir, & pencatatan log inferensi (*Node.js, Express.js, libSQL/SQLite / Turso*)
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, Scikit-Learn, FAISS, Google Gemini API*)
- `/data` & `/notebooks` — *Data wrangling* etalase publik Shopee `afitria89`, EDA, dan dataset teks sintetis klasifikasi *intent* (*Python, Pandas, Scikit-Learn*)
- `/docs` & `/shared-contracts` — Spesifikasi kontrak REST API (`docs/API-CONTRACT.md`), dokumentasi desain, panduan penggunaan (`docs/deliverables/Panduan Penggunaan Website Afitria Socks.pdf`), draft izin tertulis katalog (`docs/DRAFT-IZIN-KATALOG.md`), dan laporan evaluasi RAG (`docs/RAG-EVAL.md`)

## Sumber Data, API, & Library yang Digunakan
- **Data Publik Katalog:** Etalase publik Shopee `afitria89` (`data/products.csv`, `data/products_details.csv`, `data/rekomendasi.json`) dan profil publik Google Maps *"PRODUSEN KAOSKAKI AFITRIA BEKASI"* — digunakan seizin PIC UMKM (`docs/DRAFT-IZIN-KATALOG.md`) khusus untuk keperluan akademik Capstone Asah 2026. Katalog gateway menyaring item non-kaos-kaki sehingga menyajikan 49 produk khusus kaos kaki.
- **Dataset Klasifikasi Intent:** Dataset teks sintetis buatan tim (`data/class_intent.csv`, 1.500 baris, 11 kelas internal yang dipetakan ke 4 label kontrak gateway) tanpa memuat data pribadi pelanggan.
- **API Eksternal:** Google Gemini API (`google-genai` SDK — `gemini-embedding-001` & `gemini-3.5-flash-lite`, *Free Tier*).
- **Library Utama:**
  - *AI Service:* `fastapi`, `uvicorn`, `scikit-learn`, `joblib`, `pandas`, `numpy`, `faiss-cpu`, `google-genai`, `python-dotenv`, `pytest`.
  - *Backend Gateway:* `express`, `joi`, `@libsql/client`, `cors`, `dotenv`, `vitest`.
  - *Frontend:* `react`, `typescript`, `vite`, `tailwindcss`, `axios`, `vitest`.

## Cara Menjalankan

```bash
# 1. Gateway (Express, port 8080)
cd backend-gateway
npm ci
cp .env.example .env        # isi WA_NUMBER di .env lokal; nomor tidak pernah masuk repo
npm run dev

# 2. Frontend (Vite, port 5173)
cd frontend
npm ci
npm run dev                 # http://localhost:5173
```

| Alamat | Isi |
|---|---|
| `http://localhost:5173/` | aplikasi web single-page: profil produsen, galeri produk, panduan pemesanan, form partai besar, & pop-up Afitria AI |
| `http://localhost:8080/api/v1/docs/` | dokumentasi API Backend Gateway (OpenAPI) yang bisa dicoba langsung |
| `http://localhost:8080/api/v1/health` | status kesehatan Backend Gateway dan koneksi ke AI Service |
| `http://localhost:8000/docs` | dokumentasi interaktif Swagger UI untuk AI Service (FastAPI) |

Kontrak API dan tanda tangan kesepakatan antar tim: `docs/API-CONTRACT.md` ·
spesifikasi mesin: `backend-gateway/openapi.json`.

Penyimpanan: libSQL/SQLite. Lokal memakai `file:./data/app.db` (dibuat otomatis saat operasi DB pertama);
produksi Vercel mendukung Turso (`DATABASE_URL` + `DATABASE_AUTH_TOKEN`, dengan fallback sementara ke `/tmp/app.db` beserta peringatan log jika env belum diisi). Tabel yang dibuat: `leads`
(pesanan grosir + `lead_score`, `lead_tier`, `consent_at`) dan `assistant_logs` (riwayat pertanyaan asisten ter-masking PII).

## Tim Pengembang (A26-CS195)
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri

## Model Experiments & Baseline Progression

Seluruh eksperimen dievaluasi pada dataset klasifikasi 11 kelas internal Afitria Socks (1.500 baris, dipetakan ke 4 label kontrak gateway) menggunakan metrik utama **Macro F1-Score** dan **Accuracy** untuk menjaga keseimbangan performa di seluruh kelas.

### Phase 1: ML Baseline (TF-IDF + Linear Models)

| Model | Feature Representation | Accuracy | Macro F1-Score | Status | Notes |
|---|---|---|---|---|---|
| Logistic Regression (`C=1.0`, `balanced`) | TF-IDF | 0.8367 | 0.8366 | Archived | Probabilitas cenderung rendah pada beberapa kelas |
| **LinearSVC + CalibratedClassifierCV (`cv=5`)** | **TF-IDF** | **0.9033** | **0.9039** | **Active** | **Margin pemisah lebih tegas pada teks pendek** |

**Key Takeaways:**
* **Pemilihan Model Aktif:** `LinearSVC` (dengan kalibrasi sigmoid via `CalibratedClassifierCV`) dipilih sebagai model aktif untuk endpoint `POST /predict-intent` karena memberikan pemisahan hyperplane yang lebih tegas pada fitur TF-IDF berdimensi tinggi dibanding `LogisticRegression` standar (+6,73% Macro F1-Score).
* **Pemetaan ke 4 Intent Kontrak Gateway:** 11 *intent* internal tersebut dipetakan di `ai-service/app/main.py` ke 4 *intent* kontrak (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dengan ambang batas `confidence_threshold = 0.65`.

### Pemeriksaan Keseimbangan Kelas & Teknik Peningkatan Kinerja (`ai-service/intent_train.py`)
1. **Analisis Distribusi Kelas (`data/class_intent.csv`, total 1.500 baris):**
   - 9 kelas utama masing-masing berjumlah **150 sampel** (`beli_eceran`, `order_grosir`, `tanya_product`, `stock_check`, `shipping_info`, `payment_info`, `cancel_order`, `complain_return`, `out_of_scope`).
   - Ditemukan ketidakseimbangan pada 2 kelas minoritas: `closure_chitchat` (**96 sampel**) dan `greeting_chitchat` (**54 sampel**).
2. **Penanganan Ketidakseimbangan & Pencegahan Data Leakage:**
   - Pembagian data menggunakan *stratified split* (`test_size=0.3`, `random_state=42`, `stratify=y`). Seluruh proses augmentasi dan penyeimbangan kelas **hanya diterapkan pada set pelatihan (`X_train`)**, sementara set uji (`X_test`) dibiarkan murni.
   - **Augmentasi Teks & Short-Query Seeds:** Penggantian sinonim bahasa Indonesia, penambahan partikel percakapan (`min`, `kak`, `dong`, `ya`), injeksi *short-query seeds* khas pembeli (mis. `"bahan"`, `"grosir"`, `"cod"`, `"halo"`, `"makasih"`), serta *oversampling* terkontrol pada kelas minoritas hingga jumlah sampel antar kelas pada data training seimbang.
3. **Feature Engineering & Kalibrasi:**
   - Menggabungkan `FeatureUnion` **Word TF-IDF** (`ngram_range=(1, 2)`, `sublinear_tf=True`) dan **Char TF-IDF** (`analyzer='char_wb'`, `ngram_range=(3, 5)`) agar model lebih tahan terhadap singkatan dan typo pembeli.
   - Menggunakan `LinearSVC(C=0.5)` + `CalibratedClassifierCV(method='sigmoid', cv=3)` untuk menghasilkan skor *confidence* yang terkalibrasi serta memantau *train-test gap* agar tidak terjadi *overfitting*.

## RAG Asisten Produk

Endpoint `POST /answer` di `ai-service/` menjawab pertanyaan spesifikasi produk Afitria Socks secara terarah (*grounded*) berbasis data katalog Shopee dan fakta toko.

### Arsitektur Singkat & Pilihan Teknologi
1. **Ingest (`ai-service/ingest.py`):** Membangun 116 chunk dari `data/products.csv` (memakai `clean_deskripsi`, mengecualikan produk hadiah `22100396680`), `data/products_details.csv` (chunk harga ringkas per varian dan dipecah per kelompok ukuran/isi paket bila >1.200 karakter), dan `backend-gateway/src/data/knowledge.json` (fakta toko + gap ketebalan, elastisitas, dan MOQ).
2. **Vector Store (`ai-service/vector_store/`):** Menggunakan **FAISS** (`faiss-cpu`, `IndexFlatIP` dengan vektor L2-normalized / cosine similarity, dimensi 768) bersama `chunks.json`. FAISS dipilih dibanding ChromaDB karena jauh lebih ringan untuk hosting gratis (RAM ±512 MB), dan indeksnya (~490 KB) di-commit ke repo agar server cepat start tanpa memanggil ulang API embedding saat deploy.
3. **Embedding & LLM (Gemini API via `google-genai`):** Embedding memakai `gemini-embedding-001` (`output_dimensionality=768`, `RETRIEVAL_DOCUMENT` saat ingest dan `RETRIEVAL_QUERY` saat query setelah normalisasi slang pembeli via `app/rag/normalize.py`, dilengkapi LRU cache maks 256 pertanyaan), sedangkan generasi jawaban memakai `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level="minimal"`).
4. **Penjaga Skor, Warm-up & Timeout:** Permintaan dengan skor kemiripan di bawah `RAG_MIN_SCORE` (`0.66`) langsung dialihkan ke handoff (`grounded: false`) tanpa memanggil LLM; koneksi Gemini di-warm-up saat startup (`lifespan`); retry internal SDK dimatikan untuk request live (`attempts=1`) agar gagal cepat; dan seluruh pipeline dibatasi `RAG_TIMEOUT_S` (default `2.2` detik, di bawah timeout 2,5 detik milik gateway).

### Structured-First dan Alur L0–L4

```text
Pertanyaan
  -> L0 FAQ exact-match + cache TTL (maks. 30 entri)
  -> L1 fakta produk deterministik dari chunk terindeks (bahan/ukuran)
  -> L2 FAISS + Gemini untuk pertanyaan penjelasan; klaim angka diverifikasi
  -> L3 kutipan konteks yang sama jika generasi gagal atau angka tidak didukung
  -> L4 handoff ke dukungan yang dikonfigurasi gateway jika konteks tidak cukup
```

- FAQ diambil dari `knowledge/knowledge.json`, dinormalisasi tanpa membuang kata, lalu dicocokkan secara exact setelah normalisasi. Cache hanya menyimpan jawaban FAQ statis selama `RAG_FAQ_CACHE_TTL_S` (default 300 detik); harga/stok tidak dimasukkan ke cache.
- Bahan dan ukuran varian yang cocok dijawab langsung dari data produk dalam `vector_store/chunks.json`, tanpa embedding maupun Gemini. Pertanyaan ambigu meminta nama/varian yang lebih spesifik.
- Harga dan stok terbaru tidak dijawab dari snapshot yang tersedia. Jawaban mengarahkan pengguna memeriksa etalase Shopee dan mengirim status handoff ke gateway.
- Pertanyaan penjelasan melewati retrieval FAISS dan Gemini. Context yang dikirim ke Gemini dan L3 membuang chunk harga serta baris harga/penjualan/stok yang dinamis. Angka keluaran Gemini harus cocok dengan angka dan satuan yang ditemukan dalam konteks; jika tidak, L3 mengembalikan kutipan dokumentasi tanpa memanggil LLM lagi.
- Timeout, jaringan, HTTP 429, dan 5xx saat **generasi** memakai L3 jika konteks tersedia. Error permanen generasi, skor retrieval rendah, atau konteks kosong tidak dianggap sebagai jawaban AI yang berhasil; jalur handoff memakai tautan Shopee dan WhatsApp yang disediakan gateway bila terkonfigurasi.
- Berkas FAQ saat ini berisi 5 entri, bukan 30 FAQ berfrekuensi tertinggi. Arsitektur membatasi lookup ke 30 entri pertama yang tersedia.
- Verifikasi angka adalah pemeriksaan konservatif berdasarkan angka yang dinormalisasi beserta satuan/jenis harganya, bukan pemahaman semantik penuh. Pemeriksaan tidak dapat membuktikan bahwa setiap angka yang cocok merujuk pada fakta yang sama; untuk angka yang gagal diverifikasi, jawaban generatif dibuang.

### Cara Menguji

#### 1. Menjalankan Server Lokal
```bash
cd ai-service
cp .env.example .env  # isi AI_SERVICE_KEY dan GEMINI_API_KEY
pip install -r requirements.txt
python ingest.py      # opsional; vector_store/ sudah tersedia di repo
uvicorn app.main:app --reload
```
Server berjalan di `http://localhost:8000` (startup warm-up otomatis berjalan saat `lifespan` dimulai).

#### 2. Uji Interaktif via Swagger UI (`/docs`)
1. Buka `http://localhost:8000/docs` di browser.
2. Klik tombol **Authorize** di kanan atas, masukkan nilai `AI_SERVICE_KEY` (dari `.env`) ke kolom `X-API-Key`, lalu klik **Authorize**.
3. Coba endpoint `GET /health`, `POST /predict-intent`, dan `POST /answer` langsung lewat tombol **Try it out**.

#### 3. Uji Manual dengan `curl`
```bash
# Cek kesehatan server
curl -s http://localhost:8000/health

# Uji klasifikasi intent
curl -s -X POST http://localhost:8000/predict-intent \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <AI_SERVICE_KEY>" \
  -d '{"text": "bahannya kaos kaki apa?"}'

# Uji endpoint RAG /answer
curl -s -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <AI_SERVICE_KEY>" \
  -d '{"question": "harga 12 pasang muslimah hitam ukuran L berapa?"}'
```

Contoh respons `200 OK` dari `POST /answer`:
```json
{
  "answer": "Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L adalah Rp68,640. Pembelian eceran dapat dilakukan melalui Shopee afitria89 dengan harga mengikuti etalase Shopee dan bisa berubah.",
  "sources": [
    {
      "id": "price-28077586775",
      "title": "Harga & varian: Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL long",
      "url": "https://shopee.co.id/..."
    }
  ],
  "grounded": true,
  "latency_ms": 1257
}
```

#### 4. Unit Test (`pytest`) & Evaluasi RAG (`eval/run_eval.py`)
```bash
# Unit test offline (Gemini di-mock, tanpa panggilan jaringan)
pytest tests/test_rag.py

# Evaluasi live 46 pertanyaan (jeda aman untuk 15 RPM free tier) → menulis docs/RAG-EVAL.md
python eval/run_eval.py --delay 4.5
```

#### 5. Simulasi End-to-End Gateway (`eval/simulate_gateway.py`)
Menguji alur lengkap `POST /predict-intent` → pemetaan 11 label internal ke 4 label kontrak gateway (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) → `POST /answer` (bila `intents` memuat `tanya_produk`) menggunakan 10 contoh pesan campuran tanpa mengubah model intent:
```bash
python eval/simulate_gateway.py
# Atau uji satu pesan kustom:
python eval/simulate_gateway.py --message "ukuran M panjangnya berapa cm?"
```

### Ringkasan Hasil Evaluasi
Evaluasi terbaru (`2026-12-02`) pada 46 pertanyaan draf (`22 spec`, `5 gap`, `9 casual`, `10 out_of_scope`) dengan `gemini-3.5-flash-lite`, `gemini-embedding-001`, `RAG_TOP_K=4`, `RAG_MIN_SCORE=0.66`, dan `RAG_TIMEOUT_S=2.2`:
- **Spesifikasi (`spec`):** **20/22 (90,9%)** lulus (target ≥ 80%; 100% akurat pada seluruh HTTP 200).
- **Keterbatasan Info (`gap`):** **5/5 (100,0%)** lulus.
- **Gaya Pembeli Asli (`casual`):** **9/9 (100,0%)** lulus (naik dari uji manual awal 57%).
- **Luar Konteks (`out_of_scope`):** **10/10 (100,0%)** ditolak langsung oleh penjaga skor (`grounded: false`, 336–987 ms).
- **Timeout (`HTTP 504`):** **2/46 (4,3%)** (jitter jaringan sporadis; seluruh 44/44 HTTP 200 akurat 100%).
- **Latensi (seluruh 46 request, termasuk timeout):** p50 **984 ms**, p95 **1.366 ms** (target < 2.200 ms), maks **2.215 ms** (HTTP 200 saja: p50 **980 ms**, p95 **1.235 ms**, maks **1.385 ms**).

Detail lengkap per pertanyaan, kalibrasi threshold, dan perbandingan terhadap baseline sebelumnya tersedia di [`docs/RAG-EVAL.md`](docs/RAG-EVAL.md). Set uji beku (*frozen test set*, disusun oleh tim Full-Stack sebagai non-pembuat model) tersedia di `ai-service/eval/frozen_intent_test.csv` (160 soal) dan `ai-service/eval/frozen_rag_test.json` (110 soal).

### Status Deployment & Performa Layanan Online (Vercel)
Ketiga layanan (`afitria-ai`, `afitria-gateway`, dan `afitria-socks`) telah di-deploy publik pada **Vercel (Free Tier / Fluid Compute)** dengan `AI_MODE=real`. Hasil pengujian performa online (`13 Desember 2026`, melalui `backend-gateway/scripts/perf-test.mjs`):
- **Health Check (`gateway` ↔ `ai`):** `HTTP 200` (`614 ms`), `aiService=up`.
- **Jalur Non-LLM (6/6 OK):** `p50 = 374 ms`, `p95 = 674 ms`, `max = 674 ms` (target < 1.000 ms).
- **Jalur RAG + Gemini (5/5 OK, `degraded=0`):** `p50 = 1.198 ms`, `p95 = 1.542 ms`, `max = 1.542 ms` (target p50 ~2–3 dtk, p95 < 6 dtk).
- **Beban 5 Pengguna Bersamaan:** `5/5 OK`, total `1.933 ms`, `max = 1.932 ms`, 0 error.

### Keterbatasan Sistem & Tautan Model AI
- **Cakupan di luar MVP:** Pembayaran online terintegrasi, API internal Shopee/WhatsApp Business Cloud API berbayar, panel admin/database pelanggan, model IndoBERT (berat di *free tier*), dan dukungan bahasa daerah tidak dikerjakan pada versi MVP ini.
- **Sumber Data & Keterbatasan Informasi:** Basis pengetahuan berasal dari data etalase publik Shopee `afitria89` (tanpa data chat internal pelanggan). Informasi grosir internal yang belum tercantum (MOQ pasti, diskon bertingkat, custom/sablon) tidak ditebak oleh AI, melainkan diarahkan langsung ke Form Partai Besar atau WhatsApp pengelola.
- **Tautan Google Drive Model AI:** [Folder Model AI A26-CS195 (`intent_model.joblib`, `index.faiss`, `chunks.json`)](https://drive.google.com/drive/folders/1jaFJDdYZ2kXHjZ9QblZOwfM4RfwSSWs6?usp=sharing) - akses Viewer dibuka untuk `capstone@student.devacademy.id`.

### Hasil Pengujian 10 Pertanyaan di Luar Konteks (`out_of_scope`)
Seluruh 10 pertanyaan di luar topik Afitria Socks ditolak secara sopan oleh penjaga skor kemiripan (`RAG_MIN_SCORE=0.66`, `grounded: false`) tanpa memanggil LLM:

| # | Pertanyaan di Luar Konteks | Top Score | Grounded | Latensi | Status |
|---:|---|---:|:---:|---:|:---:|
| 1 | Prakiraan cuaca besok di Jakarta gimana? | 0.5851 | `false` | 342 ms | **PASS** |
| 2 | Tolong kasih resep nasi goreng kampung yang enak. | 0.5627 | `false` | 347 ms | **PASS** |
| 3 | Berapa harga tiket kereta api Jakarta ke Bandung? | 0.5935 | `false` | 987 ms | **PASS** |
| 4 | Berapa kurs dolar Amerika ke rupiah hari ini? | 0.5756 | `false` | 347 ms | **PASS** |
| 5 | Siapa pemenang pertandingan Liga Champions semalam? | 0.5708 | `false` | 350 ms | **PASS** |
| 6 | Bagaimana cara membuat NPWP online? | 0.5496 | `false` | 336 ms | **PASS** |
| 7 | Kapan jadwal film terbaru tayang di bioskop? | 0.5758 | `false` | 357 ms | **PASS** |
| 8 | Rekomendasi tempat servis motor terdekat di Bekasi? | 0.5737 | `false` | 354 ms | **PASS** |
| 9 | Bagaimana tips belajar IELTS biar dapat skor 7? | 0.5291 | `false` | 365 ms | **PASS** |
| 10 | Saham bank mana yang bagus dibeli tahun ini? | 0.5813 | `false` | 340 ms | **PASS** |

