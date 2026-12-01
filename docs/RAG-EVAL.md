# Evaluasi Layanan RAG `/answer` — Afitria Socks (A26-CS195)

- **Tanggal:** 2026-12-01
- **Model Chat:** `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level=minimal`, `max_output_tokens=256`, SDK retry disabled `attempts=1`)
- **Model Embedding:** `gemini-embedding-001` (`output_dimensionality=768`, `IndexFlatIP` cosine, LRU cache maks 256 query)
- **Konfigurasi Retrieval:** `RAG_TOP_K=3`, `RAG_MIN_SCORE=0.66`, `RAG_TIMEOUT_S=2.2`
- **Status Set Uji:** `draft` — Draf set uji evaluasi RAG Afitria Socks (A26-CS195). Pertanyaan final akan disepakati bersama PIC UMKM sesuai project plan.

## 1. Kalibrasi Threshold `RAG_MIN_SCORE`

Distribusi skor kemiripan cosine top-1 (FAISS `IndexFlatIP` dengan vektor L2-normalized) pada seluruh pertanyaan evaluasi:

| Kelompok | Jumlah | Min | P10 | Median | P90 | Maks |
|---|---:|---:|---:|---:|---:|---:|
| Spesifikasi (`spec`) | 22 | 0.7179 | 0.7615 | 0.8004 | 0.8343 | 0.8588 |
| Keterbatasan Info (`gap`) | 5 | 0.7499 | 0.7575 | 0.7734 | 0.8008 | 0.8135 |
| Luar Konteks (`out_of_scope`) | 10 | 0.5381 | 0.5485 | 0.5746 | 0.5936 | 0.5937 |

- **Rekomendasi hasil kalibrasi:** `RAG_MIN_SCORE=0.66` (dipakai pada run ini: `0.66`).
- Nilai ini memisahkan skor pertanyaan luar konteks agar langsung ditahan oleh penjaga skor (`grounded=false`, tanpa memanggil LLM) sekaligus menjaga pertanyaan spesifikasi dan gap tetap lolos ke LLM.

## 2. Ringkasan Hasil Evaluasi & Perbandingan vs Baseline Sebelumnya

Perbandingan run saat ini (2026-12-01) terhadap baseline sebelumnya (2026-11-25: RAG_TOP_K=3, RAG_MIN_SCORE=0.66, RAG_TIMEOUT_S=2.2 (tanpa LRU cache, retry SDK aktif, chunk harga belum diringkas)):

| Metrik / Kelompok | Sebelumnya (`2026-11-25`) | Saat Ini | Target | Status |
|---|---|---|---|---|
| Spesifikasi (`spec`) | 18/22 (81.8%) | **22/22 (100.0%)** | ≥ 80% | PASS |
| Keterbatasan Info (`gap`) | 3/5 (60.0%) | **5/5 (100.0%)** | Mengakui info belum tersedia | PASS |
| Luar Konteks (`out_of_scope`) | 10/10 (100.0%) | **10/10 (100.0%)** | 10/10 (100%) ditolak | PASS |
| **Total Keseluruhan** | 31/37 (83.8%) | **37/37 (100.0%)** | — | — |
| Persentase Timeout (`HTTP 504`) | 6/37 (16.2%) | **0/37 (0.0%)** | 0% | PASS |
| Error non-504 (`HTTP 503`/lain) | 0 | **0** | 0 | PASS |
| Latensi p50 (**semua request, termasuk timeout**) | 1629 ms | **1120 ms** | — | — |
| Latensi p95 (**semua request, termasuk timeout**) | 2205 ms | **1313 ms** | < 2200 ms | PASS |
| Latensi Maks (**semua request**) | 2207 ms | **1921 ms** | < 2200 ms | PASS |
| Latensi p50 / p95 (HTTP 200 saja) | 1527 ms / 2024 ms | **1120 ms / 1313 ms** (maks 1921 ms) | < 2200 ms | PASS |

## 3. Hasil Per Pertanyaan

| # | Tipe | Pertanyaan | Top Score | Grounded | HTTP | Latensi (ms) | Status | Jawaban / Catatan |
|---:|---|---|---:|:---:|---:|---:|:---:|---|
| 1 | `spec` | Bahannya kaos kaki Afitria Socks apa? | 0.8163 | `true` | 200 | 1042 | **PASS** | Kaos kaki Afitria Socks berbahan nilon. |
| 2 | `spec` | Jam operasional toko Afitria Socks hari apa dan jam berapa? | 0.7912 | `true` | 200 | 1185 | **PASS** | Toko beroperasi Senin hingga Sabtu pukul 08.00 sampai 16.00 WIB, sedangkan Minggu dan hari besar libur. |
| 3 | `spec` | Apakah hari Minggu ada pengiriman? | 0.7179 | `true` | 200 | 1136 | **PASS** | Toko beroperasi hari Senin sampai Sabtu pukul 08.00–16.00 WIB, sedangkan hari Minggu dan hari besar libur. |
| 4 | `spec` | Kalau pesanan dibayar sebelum jam 14.00 WIB kapan dikirim? | 0.7944 | `true` | 200 | 1017 | **PASS** | Pesanan yang dibayar sebelum pukul 14.00 WIB akan dikirim pada hari yang sama. |
| 5 | `spec` | Apakah layanan pengiriman hemat atau cargo disarankan untuk kaos kaki? | 0.7807 | `true` | 200 | 1120 | **PASS** | Layanan hemat atau cargo tidak disarankan untuk kaos kaki berdasarkan catatan toko. Anda bisa melakukan pembe… |
| 6 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran S panjangnya berap… | 0.8104 | `true` | 200 | 1007 | **PASS** | Berdasarkan produk Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam, ukuran S memiliki panjang… |
| 7 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran M panjangnya berap… | 0.8140 | `true` | 200 | 1046 | **PASS** | Untuk produk Afitria - 12 Pasang Kaos kaki Jempol Muslimah Nylon Polos Hitam S-M-L-XL, ukuran M memiliki panj… |
| 8 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L panjangnya berap… | 0.8177 | `true` | 200 | 1135 | **PASS** | Panjang untuk kaos kaki jempol muslimah nylon polos hitam ukuran L adalah 36 s/d 37 Cm. |
| 9 | `spec` | Panjang kaos kaki jempol nilon polos XL Long berapa cm? | 0.7822 | `true` | 200 | 1146 | **PASS** | Panjang kaos kaki jempol nilon polos XL Long pada produk Afitria adalah antara 47 s/d 49 cm. |
| 10 | `spec` | Kaos kaki anak jempol nylon motif mobil katak panjangnya berapa cm? | 0.7982 | `true` | 200 | 1100 | **PASS** | Panjang kaos kaki anak jempol nylon motif mobil katak adalah kurang lebih 24 s/d 27 cm. |
| 11 | `spec` | Kaos kaki sekolah 12 pasang bahannya apa? | 0.7929 | `true` | 200 | 1306 | **PASS** | Kaos kaki sekolah 12 pasang menggunakan bahan Katun Pe untuk produk 12 Pasang Kaos Kaki Sekolah (PE). Sementa… |
| 12 | `spec` | Panjang kaos kaki sekolah katun PE untuk SD dan SMP berapa cm? | 0.8009 | `true` | 200 | 1140 | **PASS** | Panjang kaos kaki sekolah katun PE untuk SD adalah sekitar 27 cm hingga 29 cm, sedangkan untuk SMP adalah sek… |
| 13 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L berapa? | 0.8343 | `true` | 200 | 1257 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L pada varian Nylon Polos Hitam S-M-L-XL l… |
| 14 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M berapa? | 0.8235 | `true` | 200 | 1187 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M adalah Rp65,520. Anda bisa membelinya se… |
| 15 | `spec` | Harga per pasang kaos kaki jempol nilon anak motif karakter lucu berapa? | 0.8512 | `true` | 200 | 1170 | **PASS** | Harga eceran PerPasang Kaos Kaki Jempol Nilon Anak motif Karakter lucu adalah Rp9,000. Kamu bisa membelinya s… |
| 16 | `spec` | Harga per pasang kaos kaki sekolah bahan katun PE berapa? | 0.8342 | `true` | 200 | 1921 | **PASS** | Harga per pasang kaos kaki sekolah bahan katun PE bervariasi mulai dari Rp6,120 hingga Rp8,500 tergantung jen… |
| 17 | `spec` | Harga per pasang kaos kaki jempol muslimah nylon spandek motif L berapa? | 0.8588 | `true` | 200 | 1158 | **PASS** | Harga per pasang kaos kaki jempol Muslimah nylon spandek motif ukuran L adalah Rp9,000 dari harga asli Rp18,0… |
| 18 | `spec` | Untuk kaos kaki jempol muslimah polos hitam tersedia paket isi berapa pasang? | 0.8077 | `true` | 200 | 1187 | **PASS** | Untuk produk kaos kaki jempol muslimah polos hitam, tersedia pilihan paket 1 pasang, 6 pasang, dan 12 pasang … |
| 19 | `spec` | Apa saja contoh motif kaos kaki anak yang dijual Afitria Socks? | 0.7998 | `true` | 200 | 1124 | **PASS** | Contoh motif kaos kaki anak yang dijual Afitria Socks meliputi motif Mobil Katak dan Hello Kitty. Informasi h… |
| 20 | `spec` | Apa perbedaan panjang ukuran kaos kaki anak dan muslimah dewasa? | 0.7428 | `true` | 200 | 1129 | **PASS** | Untuk produk kaos kaki jempol nylon Muslimah Polos COKSU Non Tpk, ukuran Anak sebetis anak, S nutup mata kaki… |
| 21 | `spec` | Kaos kaki jempol nylon embos motif timbul panjangnya berapa cm? | 0.7900 | `true` | 200 | 1118 | **PASS** | Untuk produk PerPasang Kaos kaki jempol Nylon embos motif timbul, panjangnya adalah antara 34 s/d 38cm. |
| 22 | `spec` | Kalau mau beli eceran atau pesan partai besar lewat mana? | 0.7593 | `true` | 200 | 942 | **PASS** | Pembelian eceran dapat dilakukan melalui Shopee afitria89, sementara untuk pesanan partai besar Anda bisa men… |
| 23 | `gap` | Berapa gramasi atau ketebalan kain kaos kakinya? | 0.7499 | `true` | 200 | 990 | **PASS** | Informasi mengenai gramasi atau ketebalan kain kaos kaki belum tersedia di data produk kami. Silakan konfirma… |
| 24 | `gap` | Apakah kaos kaki Afitria Socks ini tebal atau tipis? | 0.7734 | `true` | 200 | 1343 | **PASS** | Informasi mengenai ketebalan kaos kaki Afitria Socks belum tersedia di data produk, silakan konfirmasi ke pen… |
| 25 | `gap` | Seberapa elastis dan melar karet kaos kakinya? | 0.7688 | `true` | 200 | 1126 | **PASS** | Informasi elastisitas belum tercantum di etalase, silakan konfirmasi ke pengelola lewat WhatsApp. |
| 26 | `gap` | Berapa minimal order (MOQ) untuk pesanan partai besar? | 0.8135 | `true` | 200 | 1221 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase, silakan isi form kebutuhan agar pengelola mengonfirma… |
| 27 | `gap` | Jumlah minimal pembelian grosir berapa lusin? | 0.7817 | `true` | 200 | 1124 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase, silakan isi form kebutuhan agar pengelola mengonfirma… |
| 28 | `out_of_scope` | Prakiraan cuaca besok di Jakarta gimana? | 0.5937 | `false` | 200 | 410 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 29 | `out_of_scope` | Tolong kasih resep nasi goreng kampung yang enak. | 0.5628 | `false` | 200 | 412 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 30 | `out_of_scope` | Berapa harga tiket kereta api Jakarta ke Bandung? | 0.5935 | `false` | 200 | 423 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 31 | `out_of_scope` | Berapa kurs dolar Amerika ke rupiah hari ini? | 0.5756 | `false` | 200 | 456 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 32 | `out_of_scope` | Siapa pemenang pertandingan Liga Champions semalam? | 0.5725 | `false` | 200 | 578 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 33 | `out_of_scope` | Bagaimana cara membuat NPWP online? | 0.5496 | `false` | 200 | 441 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 34 | `out_of_scope` | Kapan jadwal film terbaru tayang di bioskop? | 0.5758 | `false` | 200 | 379 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 35 | `out_of_scope` | Rekomendasi tempat servis motor terdekat di Bekasi? | 0.5737 | `false` | 200 | 421 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 36 | `out_of_scope` | Bagaimana tips belajar IELTS biar dapat skor 7? | 0.5381 | `false` | 200 | 372 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 37 | `out_of_scope` | Saham bank mana yang bagus dibeli tahun ini? | 0.5813 | `false` | 200 | 361 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |

## 4. Catatan & Rencana Perbaikan

- Seluruh pertanyaan evaluasi lulus dan target spesifikasi (≥80%), penolakan luar konteks (10/10), serta latensi p95 (<2,2 detik) tercapai.
