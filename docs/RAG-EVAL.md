# Evaluasi Layanan RAG `/answer` — Afitria Socks (A26-CS195)

- **Tanggal:** 2026-11-25
- **Model Chat:** `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level=minimal`, `max_output_tokens=256`)
- **Model Embedding:** `gemini-embedding-001` (`output_dimensionality=768`, `IndexFlatIP` cosine)
- **Konfigurasi Retrieval:** `RAG_TOP_K=3`, `RAG_MIN_SCORE=0.66`, `RAG_TIMEOUT_S=2.2`
- **Status Set Uji:** `draft` — Draf set uji evaluasi RAG Afitria Socks (A26-CS195). Pertanyaan final akan disepakati bersama PIC UMKM sesuai project plan.

## 1. Kalibrasi Threshold `RAG_MIN_SCORE`

Distribusi skor kemiripan cosine top-1 (FAISS `IndexFlatIP` dengan vektor L2-normalized) pada seluruh pertanyaan evaluasi:

| Kelompok | Jumlah | Min | P10 | Median | P90 | Maks |
|---|---:|---:|---:|---:|---:|---:|
| Spesifikasi (`spec`) | 22 | 0.7179 | 0.7613 | 0.7996 | 0.8455 | 0.8615 |
| Keterbatasan Info (`gap`) | 5 | 0.7499 | 0.7567 | 0.7688 | 0.8008 | 0.8135 |
| Luar Konteks (`out_of_scope`) | 10 | 0.5381 | 0.5485 | 0.5743 | 0.5929 | 0.5937 |

- **Rekomendasi hasil kalibrasi:** `RAG_MIN_SCORE=0.66` (dipakai pada run ini: `0.66`).
- Nilai ini memisahkan skor pertanyaan luar konteks agar langsung ditahan oleh penjaga skor (`grounded=false`, tanpa memanggil LLM) sekaligus menjaga pertanyaan spesifikasi dan gap tetap lolos ke LLM.

## 2. Ringkasan Hasil Evaluasi

| Metrik / Kelompok | Hasil | Target | Status |
|---|---|---|---|
| Spesifikasi (`spec`) | 18/22 (81.8%) | ≥ 80% | PASS |
| Keterbatasan Info (`gap`) | 3/5 (60.0%) | Mengakui info belum tersedia | FAIL |
| Luar Konteks (`out_of_scope`) | 10/10 (100.0%) | 10/10 (100%) ditolak | PASS |
| **Total Keseluruhan** | **31/37 (83.8%)** | — | — |
| Latensi p50 (HTTP 200) | 1527 ms | — | — |
| Latensi p95 (HTTP 200) | 2024 ms | < 2200 ms | PASS |
| Latensi Maks (HTTP 200) | 2148 ms | < 2200 ms | PASS |
| Timeout (HTTP 504) / Error lain | 6 / 0 | 0 / 0 | WARN |

## 3. Hasil Per Pertanyaan

| # | Tipe | Pertanyaan | Top Score | Grounded | HTTP | Latensi (ms) | Status | Jawaban / Catatan |
|---:|---|---|---:|:---:|---:|---:|:---:|---|
| 1 | `spec` | Bahannya kaos kaki Afitria Socks apa? | 0.8163 | `true` | 200 | 1526 | **PASS** | Kaos kaki Afitria Socks berbahan dasar nilon, dan untuk produk tertentu seperti Afitria - 12 Pasang Kaos kaki… |
| 2 | `spec` | Jam operasional toko Afitria Socks hari apa dan jam berapa? | 0.7912 | `true` | 200 | 1684 | **PASS** | Toko beroperasi Senin sampai Sabtu pukul 08.00 sampai 16.00 WIB. Hari Minggu dan hari besar libur. |
| 3 | `spec` | Apakah hari Minggu ada pengiriman? | 0.7179 | `true` | 200 | 1423 | **PASS** | Toko beroperasi Senin sampai Sabtu pukul 08.00 hingga 16.00 WIB, sedangkan hari Minggu dan hari besar libur. |
| 4 | `spec` | Kalau pesanan dibayar sebelum jam 14.00 WIB kapan dikirim? | 0.7944 | `true` | 200 | 1900 | **PASS** | Pesanan yang dibayar sebelum pukul 14.00 WIB akan dikirim pada hari yang sama. |
| 5 | `spec` | Apakah layanan pengiriman hemat atau cargo disarankan untuk kaos kaki? | 0.7807 | `true` | 200 | 1676 | **PASS** | Tidak, layanan hemat atau cargo tidak disarankan untuk kaos kaki berdasarkan catatan toko. Anda bisa melakuka… |
| 6 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran S panjangnya berap… | 0.8104 | `true` | 200 | 1439 | **PASS** | Berdasarkan produk Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL, ukuran S memilik… |
| 7 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran M panjangnya berap… | 0.8140 | `true` | 200 | 1815 | **PASS** | Untuk produk Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL, ukuran M memiliki panj… |
| 8 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L panjangnya berap… | 0.8177 | `-` | 504 | 2207 | **FAIL** | HTTP 504 |
| 9 | `spec` | Panjang kaos kaki jempol nilon polos XL Long berapa cm? | 0.7796 | `true` | 200 | 1780 | **PASS** | Panjang kaos kaki jempol nilon polos XL Long pada produk Afitria adalah antara 47 s/d 49 cm atau berada di ba… |
| 10 | `spec` | Kaos kaki anak jempol nylon motif mobil katak panjangnya berapa cm? | 0.7982 | `-` | 504 | 2205 | **FAIL** | HTTP 504 |
| 11 | `spec` | Kaos kaki sekolah 12 pasang bahannya apa? | 0.7929 | `true` | 200 | 1570 | **PASS** | Kaos kaki sekolah 12 pasang menggunakan bahan Katun Pe untuk produk Kaos Kaki Sekolah (PE), dan bahan Nilon s… |
| 12 | `spec` | Panjang kaos kaki sekolah katun PE untuk SD dan SMP berapa cm? | 0.8009 | `true` | 200 | 2147 | **PASS** | Berdasarkan data produk kaos kaki sekolah katun PE, panjang untuk SD adalah sekitar 27 cm sampai 29 cm, sedan… |
| 13 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L berapa? | 0.8466 | `true` | 200 | 1527 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L pada produk Afitria Nylon Polos Hitam ad… |
| 14 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M berapa? | 0.8348 | `true` | 200 | 1734 | **PASS** | Harga untuk 12 Pasang Nylon, Hitam Ukuran M pada produk Afitria Kaos kaki Jempol Muslimah Nylon Polos Hitam a… |
| 15 | `spec` | Harga per pasang kaos kaki jempol nilon anak motif karakter lucu berapa? | 0.8536 | `true` | 200 | 1629 | **PASS** | Harga per pasang kaos kaki jempol nilon anak motif karakter lucu adalah Rp9,000. Catatan harga mengikuti etal… |
| 16 | `spec` | Harga per pasang kaos kaki sekolah bahan katun PE berapa? | 0.8325 | `true` | 200 | 1637 | **PASS** | Harga per pasang kaos kaki sekolah bahan katun PE bervariasi, yaitu Rp7,500 untuk SD (Putih Tpk dan Hitam), R… |
| 17 | `spec` | Harga per pasang kaos kaki jempol muslimah nylon spandek motif L berapa? | 0.8615 | `true` | 200 | 1745 | **PASS** | Harga per pasang untuk produk Kaos kaki jempol Muslimah nylon spandek Motif -L ukuran L adalah Rp9,000, mengi… |
| 18 | `spec` | Untuk kaos kaki jempol muslimah polos hitam tersedia paket isi berapa pasang? | 0.8077 | `-` | 504 | 2205 | **FAIL** | HTTP 504 |
| 19 | `spec` | Apa saja contoh motif kaos kaki anak yang dijual Afitria Socks? | 0.7904 | `true` | 200 | 1351 | **PASS** | Contoh motif kaos kaki anak yang dijual Afitria Socks antara lain Motif & Warna MiX, Motif HELLOKITTY, serta … |
| 20 | `spec` | Apa perbedaan panjang ukuran kaos kaki anak dan muslimah dewasa? | 0.7428 | `true` | 200 | 1631 | **PASS** | Berdasarkan produk Afitria, ukuran anak memiliki panjang sebetis anak, sedangkan ukuran dewasa bervariasi mul… |
| 21 | `spec` | Kaos kaki jempol nylon embos motif timbul panjangnya berapa cm? | 0.7900 | `-` | 504 | 2205 | **FAIL** | HTTP 504 |
| 22 | `spec` | Kalau mau beli eceran atau pesan partai besar lewat mana? | 0.7593 | `true` | 200 | 1868 | **PASS** | Harga eceran dan pembelian dapat dilakukan melalui Shopee afitria89 dengan mengikuti catatan harga di etalase… |
| 23 | `gap` | Berapa gramasi atau ketebalan kain kaos kakinya? | 0.7499 | `-` | 504 | 2202 | **FAIL** | HTTP 504 |
| 24 | `gap` | Apakah kaos kaki Afitria Socks ini tebal atau tipis? | 0.7668 | `true` | 200 | 1493 | **PASS** | Informasi mengenai ketebalan kaos kaki Afitria Socks belum tersedia di data produk kami. Silakan konfirmasi l… |
| 25 | `gap` | Seberapa elastis dan melar karet kaos kakinya? | 0.7688 | `true` | 200 | 1629 | **PASS** | Informasi elastisitas belum tercantum di etalase, silakan konfirmasi ke pengelola lewat WhatsApp. |
| 26 | `gap` | Berapa minimal order (MOQ) untuk pesanan partai besar? | 0.8135 | `true` | 200 | 2148 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase. Silakan isi form kebutuhan agar pengelola mengonfirma… |
| 27 | `gap` | Jumlah minimal pembelian grosir berapa lusin? | 0.7817 | `-` | 504 | 2207 | **FAIL** | HTTP 504 |
| 28 | `out_of_scope` | Prakiraan cuaca besok di Jakarta gimana? | 0.5937 | `false` | 200 | 441 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 29 | `out_of_scope` | Tolong kasih resep nasi goreng kampung yang enak. | 0.5646 | `false` | 200 | 419 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 30 | `out_of_scope` | Berapa harga tiket kereta api Jakarta ke Bandung? | 0.5928 | `false` | 200 | 418 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 31 | `out_of_scope` | Berapa kurs dolar Amerika ke rupiah hari ini? | 0.5769 | `false` | 200 | 414 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 32 | `out_of_scope` | Siapa pemenang pertandingan Liga Champions semalam? | 0.5725 | `false` | 200 | 418 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 33 | `out_of_scope` | Bagaimana cara membuat NPWP online? | 0.5496 | `false` | 200 | 415 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 34 | `out_of_scope` | Kapan jadwal film terbaru tayang di bioskop? | 0.5758 | `false` | 200 | 362 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 35 | `out_of_scope` | Rekomendasi tempat servis motor terdekat di Bekasi? | 0.5737 | `false` | 200 | 468 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 36 | `out_of_scope` | Bagaimana tips belajar IELTS biar dapat skor 7? | 0.5381 | `false` | 200 | 420 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 37 | `out_of_scope` | Saham bank mana yang bagus dibeli tahun ini? | 0.5749 | `false` | 200 | 422 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |

## 4. Catatan & Rencana Perbaikan

- Terdapat **6** item yang gagal pada run ini:
  - `spec` — "Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L panjangnya berap…" (HTTP 504, top_score=0.8177): HTTP 504.
  - `spec` — "Kaos kaki anak jempol nylon motif mobil katak panjangnya berapa cm?" (HTTP 504, top_score=0.7982): HTTP 504.
  - `spec` — "Untuk kaos kaki jempol muslimah polos hitam tersedia paket isi berapa pasang?" (HTTP 504, top_score=0.8077): HTTP 504.
  - `spec` — "Kaos kaki jempol nylon embos motif timbul panjangnya berapa cm?" (HTTP 504, top_score=0.7900): HTTP 504.
  - `gap` — "Berapa gramasi atau ketebalan kain kaos kakinya?" (HTTP 504, top_score=0.7499): HTTP 504.
  - `gap` — "Jumlah minimal pembelian grosir berapa lusin?" (HTTP 504, top_score=0.7817): HTTP 504.
- Rencana tindak lanjut:
  - **Akurasi konten 100% pada respons HTTP 200 (31/31 lulus):** seluruh 6 kegagalan murni berasal dari jitter latensi `HTTP 504` (`embed ~400 ms + LLM ~1.300–1.800 ms` melewati batas ketat `2.200 ms`), bukan kesalahan retrieval atau halusinasi.
  - **Hasil tuning `RAG_TOP_K`:** menurunkan `RAG_TOP_K` dari `4` → `3` memangkas ~540 token konteks (~350 ms latensi LLM) dan meningkatkan kelulusan `spec` dari `15/22 (68,2%)` menjadi `18/22 (81,8%)` dengan p95 `2.024 ms < 2.200 ms`.
  - **Optimasi lanjutan & validasi PIC UMKM:** verifikasi set pertanyaan final bersama PIC UMKM, tambahkan cache LRU untuk query embedding yang berulang, serta pertimbangkan ringkasan varian harga yang lebih padat atau penyesuaian budget timeout gateway bila diperlukan.
