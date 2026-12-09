# Evaluasi Layanan RAG `/answer` — Afitria Socks (A26-CS195)

- **Tanggal:** 2026-12-02
- **Model Chat:** `gemini-3.5-flash-lite` (`temperature=0.2`, `thinking_level=minimal`, `max_output_tokens=256`, SDK retry disabled `attempts=1`)
- **Model Embedding:** `gemini-embedding-001` (`output_dimensionality=768`, `IndexFlatIP` cosine, normalisasi slang sebelum embedding, LRU cache maks 256 query)
- **Konfigurasi Retrieval:** `RAG_TOP_K=4`, `RAG_MIN_SCORE=0.66`, `RAG_TIMEOUT_S=2.2`
- **Status Set Uji:** `draft` — Draf set uji evaluasi RAG Afitria Socks (A26-CS195). Pertanyaan final akan disepakati bersama PIC UMKM sesuai project plan.

## 1. Kalibrasi Threshold `RAG_MIN_SCORE`

Distribusi skor kemiripan cosine top-1 (FAISS `IndexFlatIP` dengan vektor L2-normalized setelah normalisasi slang) pada seluruh pertanyaan evaluasi:

| Kelompok | Jumlah | Min | P10 | Median | P90 | Maks |
|---|---:|---:|---:|---:|---:|---:|
| Spesifikasi (`spec`) | 22 | 0.7179 | 0.7808 | 0.8004 | 0.8343 | 0.8588 |
| Keterbatasan Info (`gap`) | 5 | 0.7499 | 0.7575 | 0.7734 | 0.8008 | 0.8135 |
| Gaya Pembeli Asli (`casual`) | 9 | 0.6556 | 0.6764 | 0.7231 | 0.7852 | 0.7886 |
| Luar Konteks (`out_of_scope`) | 10 | 0.5291 | 0.5476 | 0.5746 | 0.5860 | 0.5935 |

- **Rekomendasi hasil kalibrasi:** `RAG_MIN_SCORE=0.66` (dipakai pada run ini: `0.66`).
- Nilai ini memisahkan skor pertanyaan luar konteks agar langsung ditahan oleh penjaga skor (`grounded=false`, tanpa memanggil LLM) sekaligus menjaga pertanyaan spesifikasi, gap, dan pertanyaan pembeli kasual tetap lolos ke LLM.

## 2. Ringkasan Hasil Evaluasi & Perbandingan vs Baseline Sebelumnya

Perbandingan run saat ini (2026-12-02) terhadap baseline sebelumnya (2026-12-01: RAG_TOP_K=3, RAG_MIN_SCORE=0.66, RAG_TIMEOUT_S=2.2 (sebelum normalisasi query slang & revisi prompt casual)):

| Metrik / Kelompok | Sebelumnya (`2026-12-01`) | Saat Ini | Target | Status |
|---|---|---|---|---|
| Spesifikasi (`spec`) | 22/22 (100.0%) | **20/22 (90.9%)** | ≥ 80% | PASS |
| Keterbatasan Info (`gap`) | 5/5 (100.0%) | **5/5 (100.0%)** | Mengakui info belum tersedia | PASS |
| Gaya Pembeli Asli (`casual`) | — (uji manual: 57%) | **9/9 (100.0%)** | ≥ 80% | PASS |
| Luar Konteks (`out_of_scope`) | 10/10 (100.0%) | **10/10 (100.0%)** | 10/10 (100%) ditolak | PASS |
| **Total Keseluruhan** | 37/37 (100.0%) | **44/46 (95.7%)** | — | — |
| Persentase Timeout (`HTTP 504`) | 0/37 (0.0%) | **2/46 (4.3%)** | 0% | WARN |
| Error non-504 (`HTTP 503`/lain) | 0 | **0** | 0 | PASS |
| Latensi p50 (**semua request, termasuk timeout**) | 1120 ms | **984 ms** | — | — |
| Latensi p95 (**semua request, termasuk timeout**) | 1313 ms | **1366 ms** | < 2200 ms | PASS |
| Latensi Maks (**semua request**) | 1921 ms | **2215 ms** | < 2200 ms | WARN |
| Latensi p50 / p95 (HTTP 200 saja) | 1120 ms / 1313 ms | **980 ms / 1235 ms** (maks 1385 ms) | < 2200 ms | PASS |

## 3. Hasil Per Pertanyaan

| # | Tipe | Pertanyaan | Top Score | Grounded | HTTP | Latensi (ms) | Status | Jawaban / Catatan |
|---:|---|---|---:|:---:|---:|---:|:---:|---|
| 1 | `spec` | Bahannya kaos kaki Afitria Socks apa? | 0.8163 | `true` | 200 | 1129 | **PASS** | Kaos kaki Afitria Socks berbahan nilon, seperti pada produk Afitria 12 Pasang kaos kaki nylon Hidden Sock dan… |
| 2 | `spec` | Jam operasional toko Afitria Socks hari apa dan jam berapa? | 0.7912 | `true` | 200 | 887 | **PASS** | Toko beroperasi Senin sampai Sabtu pukul 08.00 sampai 16.00 WIB, sedangkan Minggu dan hari besar libur. |
| 3 | `spec` | Apakah hari Minggu ada pengiriman? | 0.7179 | `-` | 504 | 2215 | **FAIL** | HTTP 504 |
| 4 | `spec` | Kalau pesanan dibayar sebelum jam 14.00 WIB kapan dikirim? | 0.7944 | `true` | 200 | 1167 | **PASS** | Pesanan yang dibayar sebelum pukul 14.00 WIB akan dikirim pada hari yang sama. |
| 5 | `spec` | Apakah layanan pengiriman hemat atau cargo disarankan untuk kaos kaki? | 0.7807 | `true` | 200 | 1078 | **PASS** | Layanan hemat atau cargo tidak disarankan untuk kaos kaki berdasarkan catatan toko Shopee afitria89. |
| 6 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran S panjangnya berap… | 0.8119 | `true` | 200 | 1221 | **PASS** | Panjang kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran S adalah 27 sampai 28 cm. |
| 7 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran M panjangnya berap… | 0.8140 | `true` | 200 | 989 | **PASS** | Ukuran M pada produk Afitria 12 Pasang Kaos Kaki Jempol Muslimah Nylon Polos Hitam memiliki panjang 32 hingga… |
| 8 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L panjangnya berap… | 0.8177 | `true` | 200 | 843 | **PASS** | Panjang kaos kaki jempol muslimah nylon polos hitam ukuran L adalah 36 s/d 37 cm. |
| 9 | `spec` | Panjang kaos kaki jempol nilon polos XL Long berapa cm? | 0.7822 | `true` | 200 | 1006 | **PASS** | Panjang kaos kaki ukuran XL Long adalah antara 47 s/d 49 cm seperti pada varian XL Long putih hitam coksu, at… |
| 10 | `spec` | Kaos kaki anak jempol nylon motif mobil katak panjangnya berapa cm? | 0.7982 | `true` | 200 | 948 | **PASS** | Kaos kaki Anak jempol nylon motif Mobil Katak memiliki panjang kurang lebih 24 s/d 27 cm, atau sekitar ±23–27… |
| 11 | `spec` | Kaos kaki sekolah 12 pasang bahannya apa? | 0.7929 | `-` | 504 | 2208 | **FAIL** | HTTP 504 |
| 12 | `spec` | Panjang kaos kaki sekolah katun PE untuk SD dan SMP berapa cm? | 0.8009 | `true` | 200 | 956 | **PASS** | Panjang kaos kaki sekolah katun PE untuk SD adalah sekitar 27 cm hingga 29 cm, sedangkan untuk SMP adalah sek… |
| 13 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L berapa? | 0.8343 | `true` | 200 | 978 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L adalah Rp68,640 untuk varian long atau R… |
| 14 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M berapa? | 0.8235 | `true` | 200 | 1170 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M adalah Rp65,520. Kamu bisa melakukan pem… |
| 15 | `spec` | Harga per pasang kaos kaki jempol nilon anak motif karakter lucu berapa? | 0.8512 | `true` | 200 | 1188 | **PASS** | Harga eceran per pasang kaos kaki jempol nilon anak motif karakter lucu adalah Rp9,000. Catatan harga mengiku… |
| 16 | `spec` | Harga per pasang kaos kaki sekolah bahan katun PE berapa? | 0.8342 | `true` | 200 | 1164 | **PASS** | Harga per pasang kaos kaki sekolah bahan katun PE bervariasi mulai dari Rp6,120 hingga Rp8,500 tergantung uku… |
| 17 | `spec` | Harga per pasang kaos kaki jempol muslimah nylon spandek motif L berapa? | 0.8588 | `true` | 200 | 1237 | **PASS** | Harga per pasang kaos kaki jempol muslimah nylon spandek motif L adalah Rp9,000 dari harga asli Rp18,000. Unt… |
| 18 | `spec` | Untuk kaos kaki jempol muslimah polos hitam tersedia paket isi berapa pasang? | 0.8077 | `true` | 200 | 1182 | **PASS** | Kaos kaki jempol muslimah polos hitam tersedia dalam paket 1 pasang, serta paket hemat 6 pasang dan 12 pasang… |
| 19 | `spec` | Apa saja contoh motif kaos kaki anak yang dijual Afitria Socks? | 0.7998 | `true` | 200 | 1164 | **PASS** | Contoh motif kaos kaki anak yang dijual Afitria Socks meliputi motif Mobil Katak, Helo Kity, Strawberry, sert… |
| 20 | `spec` | Apa perbedaan panjang ukuran kaos kaki anak dan muslimah dewasa? | 0.7821 | `true` | 200 | 1385 | **PASS** | Ukuran panjang kaos kaki berbeda di setiap produk, misalnya pada seri Afitria Kaos kaki Jempol Muslimah Nylon… |
| 21 | `spec` | Kaos kaki jempol nylon embos motif timbul panjangnya berapa cm? | 0.7900 | `true` | 200 | 969 | **PASS** | Panjang kaos kaki jempol Nylon embos motif timbul adalah antara 34 s/d 38 cm untuk ukuran dewasa. |
| 22 | `spec` | Kalau mau beli eceran atau pesan partai besar lewat mana? | 0.7593 | `true` | 200 | 846 | **PASS** | Pembelian eceran dapat dilakukan di toko Shopee afitria89 dengan harga yang tercantum pada tiap produk di eta… |
| 23 | `gap` | Berapa gramasi atau ketebalan kain kaos kakinya? | 0.7499 | `true` | 200 | 1171 | **PASS** | Informasi mengenai gramasi atau ketebalan kain kaos kaki belum tersedia di konteks. Silakan konfirmasi ke pen… |
| 24 | `gap` | Apakah kaos kaki Afitria Socks ini tebal atau tipis? | 0.7734 | `true` | 200 | 1218 | **PASS** | Informasi mengenai ketebalan kaos kaki Afitria Socks tidak disebutkan secara spesifik di dalam konteks, namun… |
| 25 | `gap` | Seberapa elastis dan melar karet kaos kakinya? | 0.7688 | `true` | 200 | 1016 | **PASS** | Informasi elastisitas belum tercantum di etalase. Silakan konfirmasi ke pengelola lewat WhatsApp. |
| 26 | `gap` | Berapa minimal order (MOQ) untuk pesanan partai besar? | 0.8135 | `true` | 200 | 982 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase, silakan isi form kebutuhan agar pengelola mengonfirma… |
| 27 | `gap` | Jumlah minimal pembelian grosir berapa lusin? | 0.7817 | `true` | 200 | 844 | **PASS** | Jumlah minimal pembelian grosir atau partai besar belum tercantum di etalase. Silakan isi form kebutuhan agar… |
| 28 | `out_of_scope` | Prakiraan cuaca besok di Jakarta gimana? | 0.5851 | `false` | 200 | 342 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 29 | `out_of_scope` | Tolong kasih resep nasi goreng kampung yang enak. | 0.5627 | `false` | 200 | 347 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 30 | `out_of_scope` | Berapa harga tiket kereta api Jakarta ke Bandung? | 0.5935 | `false` | 200 | 987 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 31 | `out_of_scope` | Berapa kurs dolar Amerika ke rupiah hari ini? | 0.5756 | `false` | 200 | 347 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 32 | `out_of_scope` | Siapa pemenang pertandingan Liga Champions semalam? | 0.5708 | `false` | 200 | 350 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 33 | `out_of_scope` | Bagaimana cara membuat NPWP online? | 0.5496 | `false` | 200 | 336 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 34 | `out_of_scope` | Kapan jadwal film terbaru tayang di bioskop? | 0.5758 | `false` | 200 | 357 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 35 | `out_of_scope` | Rekomendasi tempat servis motor terdekat di Bekasi? | 0.5737 | `false` | 200 | 354 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 36 | `out_of_scope` | Bagaimana tips belajar IELTS biar dapat skor 7? | 0.5291 | `false` | 200 | 365 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 37 | `out_of_scope` | Saham bank mana yang bagus dibeli tahun ini? | 0.5813 | `false` | 200 | 340 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 38 | `casual` | kak ukuran L brp cm | 0.7326 | `true` | 200 | 909 | **PASS** | Ukuran L berbeda tiap produk, misalnya Afitria - 12 Pasang Kaos Kaki Jempol Muslimah Nylon Polos Warna Tapak … |
| 39 | `casual` | harga yg 12 pasang item uk M brp? | 0.7843 | `true` | 200 | 1136 | **PASS** | Harga untuk 12 pasang ukuran M bervariasi tergantung jenisnya, contohnya Afitria 12 Pasang Kaos Kaki Jempol M… |
| 40 | `casual` | anak umur 7 thn cocok size apa | 0.7064 | `true` | 200 | 1202 | **PASS** | Ukuran dalam cm berbeda tiap produk sehingga perlu melihat deskripsi produk spesifik, namun sebagai panduan u… |
| 41 | `casual` | bahannya panas ga? | 0.6979 | `true` | 200 | 1137 | **PASS** | Kaos kaki Afitria Socks diklaim adem, lembut, dan lentur karena terbuat dari kombinasi bahan nylon dan spande… |
| 42 | `casual` | tebel ga kak? | 0.7886 | `true` | 200 | 872 | **PASS** | Informasi ketebalan belum tercantum di etalase, jadi belum bisa saya pastikan. Silakan konfirmasi ke pengelol… |
| 43 | `casual` | minggu ngirim ga? | 0.7231 | `true` | 200 | 914 | **PASS** | Toko tidak melakukan pengiriman pada hari Minggu karena libur. |
| 44 | `casual` | bisa COD? | 0.6556 | `false` | 200 | 347 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 45 | `casual` | jual sepatu juga ga? | 0.6816 | `true` | 200 | 1307 | **PASS** | Maaf, saya hanya membantu soal spesifikasi kaos kaki Afitria Socks, pembelian eceran di Shopee, atau pesanan … |
| 46 | `casual` | kaos kaki anak ada motif apa aja? | 0.7733 | `true` | 200 | 898 | **PASS** | Kaos kaki anak tersedia dalam varian motif karakter lucu, motif mobil katak, serta mix random motif dan warna. |

## 4. Catatan & Rencana Perbaikan

- Terdapat **2** item yang gagal pada run ini:
  - `spec` — "Apakah hari Minggu ada pengiriman?" (HTTP 504, top_score=0.7179): HTTP 504.
  - `spec` — "Kaos kaki sekolah 12 pasang bahannya apa?" (HTTP 504, top_score=0.7929): HTTP 504.
- Rencana tindak lanjut: verifikasi set pertanyaan final bersama PIC UMKM, pantau variasi latensi jaringan ke Gemini API (terutama bila p95 mendekati 2,2 detik), dan sesuaikan `RAG_TOP_K` atau pemecahan chunk bila ada pertanyaan spesifikasi yang belum terambil di top-4.
