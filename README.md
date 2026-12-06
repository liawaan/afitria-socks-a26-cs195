# Afitria Socks — Web Profil, Katalog Interaktif & Asisten Produk AI (MVP)

**Capstone Project Asah 2026 (Dicoding & GoTo) — Tim A26-CS195**

Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi.
Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi.

## Latar Belakang & Solusi
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual.
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual.

Aplikasi ini menyelesaikan masalah tersebut melalui satu alur terpadu:
1. **Profil Produsen & Katalog Interaktif:** Menampilkan informasi pabrik langsung tangan pertama serta rekomendasi spesifikasi produk hasil olahan tim Data Science.
2. **Widget Asisten Informasi Produk (AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG).
1. **Profil Produsen & Katalog Interaktif:** Menampilkan informasi pabrik langsung tangan pertama serta rekomendasi spesifikasi produk hasil olahan tim Data Science.
2. **Widget Asisten Informasi Produk (AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG).
3. **Pemilahan & Routing Pembeli Otomatis:**
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`.
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur.
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`.
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur.

## Arsitektur & Pembagian Modul
- `/frontend` — Antarmuka web responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), generator routing WhatsApp, & pencatatan log inferensi (*Node.js, Express.js, PostgreSQL/MySQL*)
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, FAISS/ChromaDB, Gemini API*)
- `/data-science` — *Data wrangling* etalase publik Shopee, EDA, dan dataset teks sintetis 4 *intent* (*Python, Pandas, Scikit-Learn*)
- `/shared-contracts` — Spesifikasi kontrak REST API dan *mock data* antar-divisi
- `/frontend` — Antarmuka web responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), generator routing WhatsApp, & pencatatan log inferensi (*Node.js, Express.js, PostgreSQL/MySQL*)
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, FAISS/ChromaDB, Gemini API*)
- `/data-science` — *Data wrangling* etalase publik Shopee, EDA, dan dataset teks sintetis 4 *intent* (*Python, Pandas, Scikit-Learn*)
- `/shared-contracts` — Spesifikasi kontrak REST API dan *mock data* antar-divisi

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
| `http://localhost:5173/` | aplikasi: katalog, asisten produk, formulir partai besar, angka toko |
| `http://localhost:5173/profil/` | halaman profil & popularitas toko (halaman statis v5, disajikan apa adanya) |
| `http://localhost:8080/api/v1/docs/` | dokumentasi API (OpenAPI) yang bisa dicoba langsung |
| `http://localhost:8080/api/v1/stats` | angka toko yang dipakai halaman profil dan dasbor |

Kontrak API dan tanda tangan kesepakatan antar tim: `docs/API-CONTRACT.md` ·
spesifikasi mesin: `backend-gateway/openapi.json`.

Penyimpanan: libSQL/SQLite. Lokal memakai `file:./data/app.db` (dibuat otomatis saat boot);
produksi memakai Turso (`DATABASE_URL` + `DATABASE_AUTH_TOKEN`). Tabel yang dibuat: `leads`
(pesanan grosir) dan `assistant_logs` (riwayat pertanyaan asisten).

## Tim Pengembang (A26-CS195)
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri

## Model Experiments & Baseline Progression

Seluruh eksperimen dievaluasi pada dataset klasifikasi 10 intent Afitria Socks (1.500 baris, *stratified split* 80:20) menggunakan metrik utama **Macro F1-Score** dan **Accuracy** untuk menjaga keseimbangan performa di seluruh kelas.

### Phase 1: ML Baseline (TF-IDF + Linear Models)

| Model | Feature Representation | Accuracy | Macro F1-Score | Status | Notes |
|---|---|---|---|---|---|
| Logistic Regression (`C=1.0`, `balanced`) | TF-IDF | 0.8367 | 0.8366 | Archived | Probabilitas cenderung rendah pada beberapa kelas |
| **LinearSVC + CalibratedClassifierCV (`cv=5`)** | **TF-IDF** | **0.9033** | **0.9039** | **Active** | **Margin pemisah lebih tegas pada teks pendek** |

**Key Takeaways:**
* **Pemilihan Model Aktif:** `LinearSVC` (dengan kalibrasi sigmoid via `CalibratedClassifierCV`) dipilih sebagai model baseline untuk endpoint `POST /predict-intent` karena memberikan pemisahan hyperplane yang lebih baik pada fitur TF-IDF berdimensi tinggi dibanding `LogisticRegression` standar.
* Penambahan augmentasi data pada data training untuk meningkatkan accuracy dan confidence score label intent pada model

## RAG Asisten Produk

Endpoint `POST /answer` di `ai-service/` menjawab pertanyaan spesifikasi produk Afitria Socks secara terarah (*grounded*) berbasis data katalog Shopee dan fakta toko.

### Arsitektur Singkat & Pilihan Teknologi
1. **Ingest (`ai-service/ingest.py`):** Membangun 117 chunk dari `data/products.csv` (memakai `clean_deskripsi`, mengecualikan produk hadiah `22100396680`), `data/products_details.csv` (chunk harga ringkas per varian dan dipecah per kelompok ukuran/isi paket bila >1.200 karakter), dan `backend-gateway/src/data/knowledge.json` (fakta toko + gap ketebalan, elastisitas, dan MOQ).
2. **Vector Store (`ai-service/vector_store/`):** Menggunakan **FAISS** (`faiss-cpu`, `IndexFlatIP` dengan vektor L2-normalized / cosine similarity, dimensi 768) bersama `chunks.json`. FAISS dipilih dibanding ChromaDB karena jauh lebih ringan untuk hosting gratis (RAM ±512 MB), dan indeksnya (~490 KB) di-commit ke repo agar server cepat start tanpa memanggil ulang API embedding saat deploy.
3. **Embedding & LLM (Gemini API via `google-genai`):** Embedding memakai `gemini-embedding-001` (`output_dimensionality=768`, `RETRIEVAL_DOCUMENT` saat ingest dan `RETRIEVAL_QUERY` saat query setelah normalisasi slang pembeli via `app/rag/normalize.py`, dilengkapi LRU cache maks 256 pertanyaan), sedangkan generasi jawaban memakai `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level="minimal"`).
4. **Penjaga Skor, Warm-up & Timeout:** Permintaan dengan skor kemiripan di bawah `RAG_MIN_SCORE` (`0.66`) langsung mengembalikan jawaban sopan (`grounded: false`) tanpa memanggil LLM; koneksi Gemini di-warm-up saat startup (`lifespan`); retry internal SDK dimatikan untuk request live (`attempts=1`) agar gagal cepat; dan seluruh pipeline dibatasi `RAG_TIMEOUT_S` (default `2.2` detik, di bawah timeout 2,5 detik milik gateway).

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

# Evaluasi live 37 pertanyaan (jeda aman untuk 15 RPM free tier) → menulis docs/RAG-EVAL.md
python eval/run_eval.py --delay 4.5
```

#### 5. Simulasi End-to-End Gateway (`eval/simulate_gateway.py`)
Menguji alur lengkap `POST /predict-intent` → pemetaan 10 label ke 4 label kontrak gateway (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) → `POST /answer` (hanya bila `tanya_produk`) menggunakan 10 contoh pesan campuran tanpa mengubah model intent:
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

Detail lengkap per pertanyaan, kalibrasi threshold, dan perbandingan terhadap baseline sebelumnya tersedia di [`docs/RAG-EVAL.md`](docs/RAG-EVAL.md).

