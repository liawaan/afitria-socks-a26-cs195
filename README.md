# Afitria Socks — Web Profil, Katalog Interaktif & Asisten Produk AI (MVP)

**Capstone Project Asah 2026 (Dicoding & GoTo) — Tim A26-CS195**

Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi.

## Latar Belakang & Solusi
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual.

Aplikasi ini menyelesaikan masalah tersebut melalui satu alur terpadu:
1. **Profil Produsen & Katalog Interaktif:** Menampilkan informasi pabrik langsung tangan pertama serta rekomendasi spesifikasi produk hasil olahan tim Data Science.
2. **Widget Asisten Informasi Produk (AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG).
3. **Pemilahan & Routing Pembeli Otomatis:**
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`.
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur.

## Arsitektur & Pembagian Modul
- `/frontend` — Antarmuka web responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), generator routing WhatsApp, & pencatatan log inferensi (*Node.js, Express.js, PostgreSQL/MySQL*)
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, FAISS/ChromaDB, Gemini API*)
- `/data-science` — *Data wrangling* etalase publik Shopee, EDA, dan dataset teks sintetis 4 *intent* (*Python, Pandas, Scikit-Learn*)
- `/shared-contracts` — Spesifikasi kontrak REST API dan *mock data* antar-divisi

## Tim Pengembang (A26-CS195)
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri

## Model Experiments & Baseline Progression

Seluruh eksperimen dievaluasi pada dataset klasifikasi 10 intent Afitria Socks (1.500 baris, *stratified split* 80:20) menggunakan metrik utama **Macro F1-Score** dan **Accuracy** untuk menjaga keseimbangan performa di seluruh kelas.

### Phase 1: ML Baseline (TF-IDF + Linear Models)

| Model | Feature Representation | Accuracy | Macro F1-Score | Status | Notes |

| Logistic Regression (`C=1.0`, `balanced`) | TF-IDF | 0.8367 | 0.8366 | Archived | Probabilitas cenderung rendah pada beberapa kelas |

| **LinearSVC + CalibratedClassifierCV (`cv=5`)** | **TF-IDF** | **0.9033** | **0.9039** | **Active** | **Margin pemisah lebih tegas pada teks pendek** |

**Key Takeaways:**
* **Pemilihan Model Aktif:** `LinearSVC` (dengan kalibrasi sigmoid via `CalibratedClassifierCV`) dipilih sebagai model baseline untuk endpoint `POST /predict-intent` karena memberikan pemisahan hyperplane yang lebih baik pada fitur TF-IDF berdimensi tinggi dibanding `LogisticRegression` standar.
* Penambahan augmentasi data pada data training untuk meningkatkan accuracy dan confidence score label intent pada model

## RAG Asisten Produk

Endpoint `POST /answer` di `ai-service/` menjawab pertanyaan spesifikasi produk Afitria Socks secara terarah (*grounded*) berbasis data katalog Shopee dan fakta toko.

### Arsitektur Singkat & Pilihan Teknologi
1. **Ingest (`ai-service/ingest.py`):** Membangun 115 chunk dari `data/products.csv` (memakai `clean_deskripsi`, mengecualikan produk hadiah `22100396680`), `data/products_details.csv` (dikelompokkan per `id_produk`), dan `backend-gateway/src/data/knowledge.json` (fakta toko + gap ketebalan, elastisitas, dan MOQ).
2. **Vector Store (`ai-service/vector_store/`):** Menggunakan **FAISS** (`faiss-cpu`, `IndexFlatIP` dengan vektor L2-normalized / cosine similarity, dimensi 768) bersama `chunks.json`. FAISS dipilih dibanding ChromaDB karena jauh lebih ringan untuk hosting gratis (RAM ±512 MB), dan indeksnya (~490 KB) di-commit ke repo agar server cepat start tanpa memanggil ulang API embedding saat deploy.
3. **Embedding & LLM (Gemini API via `google-genai`):** Embedding memakai `gemini-embedding-001` (`output_dimensionality=768`, `RETRIEVAL_DOCUMENT` saat ingest dan `RETRIEVAL_QUERY` saat query), sedangkan generasi jawaban memakai `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level="minimal"`).
4. **Penjaga Skor, Warm-up & Timeout:** Permintaan dengan skor kemiripan di bawah `RAG_MIN_SCORE` (`0.66`) langsung mengembalikan jawaban sopan (`grounded: false`) tanpa memanggil LLM; koneksi Gemini di-warm-up saat startup (`lifespan`), dan seluruh pipeline dibatasi `RAG_TIMEOUT_S=2.2` detik (di bawah timeout 2,5 detik milik gateway).

### Cara Menjalankan
```bash
cd ai-service
cp .env.example .env  # isi AI_SERVICE_KEY dan GEMINI_API_KEY
pip install -r requirements.txt
python ingest.py      # opsional; vector_store/ sudah tersedia di repo
uvicorn app.main:app --reload
```

Menjalankan unit test (tanpa panggilan jaringan, Gemini di-mock) dan evaluasi live:
```bash
pytest tests/test_rag.py
python eval/run_eval.py
```

### Contoh Request & Response `POST /answer`
```bash
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <AI_SERVICE_KEY>" \
  -d '{"question": "harga 12 pasang muslimah hitam ukuran L berapa?"}'
```

Contoh respons `200 OK`:
```json
{
  "answer": "Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L adalah Rp68,640. Pembelian eceran dapat dilakukan melalui Shopee afitria89 dengan harga mengikuti etalase Shopee dan bisa berubah.",
  "sources": [
    {
      "id": "price-28077586775",
      "title": "Harga & varian: Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL long ...",
      "url": "https://shopee.co.id/..."
    }
  ],
  "grounded": true,
  "latency_ms": 1527
}
```

### Ringkasan Hasil Evaluasi
Evaluasi pada 37 pertanyaan draf (`22 spec`, `5 gap`, `10 out_of_scope`) dengan `gemini-3.5-flash-lite`, `gemini-embedding-001`, `RAG_TOP_K=3`, dan `RAG_MIN_SCORE=0.66` (terkalibrasi dari distribusi skor `out_of_scope` maks `0.5937` vs `spec` min `0.7179`):
- **Spesifikasi (`spec`):** **18/22 (81,8%)** lulus (target ≥ 80%; 100% akurat pada seluruh respons HTTP 200).
- **Luar Konteks (`out_of_scope`):** **10/10 (100%)** ditolak langsung oleh penjaga skor (`grounded: false`, 362–468 ms).
- **Keterbatasan Info (`gap`):** **3/5 (60,0%)** lulus (3/3 akurat pada HTTP 200; 2 item kena jitter timeout HTTP 504).
- **Latensi (HTTP 200):** p50 **1.527 ms**, p95 **2.024 ms** (target < 2.200 ms), maks **2.148 ms**.

Detail lengkap per pertanyaan, kalibrasi threshold, dan catatan tindak lanjut tersedia di [`docs/RAG-EVAL.md`](docs/RAG-EVAL.md).

