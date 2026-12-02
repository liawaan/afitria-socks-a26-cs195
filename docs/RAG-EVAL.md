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
| Spesifikasi (`spec`) | 22 | 0.7179 | 0.7615 | 0.8004 | 0.8343 | 0.8588 |
| Keterbatasan Info (`gap`) | 5 | 0.7499 | 0.7575 | 0.7734 | 0.8008 | 0.8135 |
| Gaya Pembeli Asli (`casual`) | 9 | 0.6556 | 0.6764 | 0.7231 | 0.7852 | 0.7886 |
| Luar Konteks (`out_of_scope`) | 10 | 0.5381 | 0.5485 | 0.5746 | 0.5860 | 0.5935 |

- **Rekomendasi hasil kalibrasi:** `RAG_MIN_SCORE=0.66` (dipakai pada run ini: `0.66`).
- Nilai ini memisahkan skor pertanyaan luar konteks agar langsung ditahan oleh penjaga skor (`grounded=false`, tanpa memanggil LLM) sekaligus menjaga pertanyaan spesifikasi, gap, dan pertanyaan pembeli kasual tetap lolos ke LLM.

## 2. Ringkasan Hasil Evaluasi & Perbandingan vs Baseline Sebelumnya

Perbandingan run saat ini (2026-12-02) terhadap baseline sebelumnya (2026-12-01: RAG_TOP_K=3, RAG_MIN_SCORE=0.66, RAG_TIMEOUT_S=2.2 (sebelum normalisasi query slang & revisi prompt casual)):

| Metrik / Kelompok | Sebelumnya (`2026-12-01`) | Saat Ini | Target | Status |
|---|---|---|---|---|
| Spesifikasi (`spec`) | 22/22 (100.0%) | **22/22 (100.0%)** | ≥ 80% | PASS |
| Keterbatasan Info (`gap`) | 5/5 (100.0%) | **5/5 (100.0%)** | Mengakui info belum tersedia | PASS |
| Gaya Pembeli Asli (`casual`) | — (uji manual: 57%) | **8/9 (88.9%)** | ≥ 80% | PASS |
| Luar Konteks (`out_of_scope`) | 10/10 (100.0%) | **10/10 (100.0%)** | 10/10 (100%) ditolak | PASS |
| **Total Keseluruhan** | 37/37 (100.0%) | **45/46 (97.8%)** | — | — |
| Persentase Timeout (`HTTP 504`) | 0/37 (0.0%) | **0/46 (0.0%)** | 0% | PASS |
| Error non-504 (`HTTP 503`/lain) | 0 | **0** | 0 | PASS |
| Latensi p50 (**semua request, termasuk timeout**) | 1120 ms | **1043 ms** | — | — |
| Latensi p95 (**semua request, termasuk timeout**) | 1313 ms | **1313 ms** | < 2200 ms | PASS |
| Latensi Maks (**semua request**) | 1921 ms | **1390 ms** | < 2200 ms | PASS |
| Latensi p50 / p95 (HTTP 200 saja) | 1120 ms / 1313 ms | **1043 ms / 1313 ms** (maks 1390 ms) | < 2200 ms | PASS |

## 3. Hasil Per Pertanyaan

| # | Tipe | Pertanyaan | Top Score | Grounded | HTTP | Latensi (ms) | Status | Jawaban / Catatan |
|---:|---|---|---:|:---:|---:|---:|:---:|---|
| 1 | `spec` | Bahannya kaos kaki Afitria Socks apa? | 0.8163 | `true` | 200 | 1070 | **PASS** | Kaos kaki Afitria Socks berbahan nilon, dan untuk produk tertentu seperti kaos kaki anak jempol juga mengandu… |
| 2 | `spec` | Jam operasional toko Afitria Socks hari apa dan jam berapa? | 0.7912 | `true` | 200 | 1211 | **PASS** | Toko beroperasi Senin sampai Sabtu pukul 08.00 hingga 16.00 WIB, sedangkan Minggu dan hari besar libur. Infor… |
| 3 | `spec` | Apakah hari Minggu ada pengiriman? | 0.7179 | `true` | 200 | 790 | **PASS** | Tidak ada pengiriman pada hari Minggu karena toko libur pada hari Minggu dan hari besar. |
| 4 | `spec` | Kalau pesanan dibayar sebelum jam 14.00 WIB kapan dikirim? | 0.7944 | `true` | 200 | 791 | **PASS** | Pesanan yang dibayar sebelum pukul 14.00 WIB akan dikirim pada hari yang sama. |
| 5 | `spec` | Apakah layanan pengiriman hemat atau cargo disarankan untuk kaos kaki? | 0.7807 | `true` | 200 | 878 | **PASS** | Layanan hemat atau cargo tidak disarankan untuk kaos kaki. Informasi ini bersumber dari halaman toko Shopee a… |
| 6 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran S panjangnya berap… | 0.8104 | `true` | 200 | 1015 | **PASS** | Kaos kaki jempol muslimah nylon polos hitam ukuran S memiliki panjang 27 s/d 28 cm. |
| 7 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran M panjangnya berap… | 0.8140 | `true` | 200 | 1170 | **PASS** | Panjang ukuran M untuk kaos kaki jempol muslimah nylon polos hitam 12 pasang adalah 32 s/d 33 cm (pada varian… |
| 8 | `spec` | Kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L panjangnya berap… | 0.8177 | `true` | 200 | 1095 | **PASS** | Panjang kaos kaki jempol muslimah nylon polos hitam 12 pasang ukuran L pada produk Afitria - 12 Pasang Kaos k… |
| 9 | `spec` | Panjang kaos kaki jempol nilon polos XL Long berapa cm? | 0.7822 | `true` | 200 | 1171 | **PASS** | Panjang kaos kaki jempol nilon polos XL Long adalah antara 47 sampai 49 cm dan berada di bawah lutut. |
| 10 | `spec` | Kaos kaki anak jempol nylon motif mobil katak panjangnya berapa cm? | 0.7982 | `true` | 200 | 930 | **PASS** | Panjang kaos kaki anak jempol nylon motif mobil katak adalah kurang lebih 24 s/d 27 cm. |
| 11 | `spec` | Kaos kaki sekolah 12 pasang bahannya apa? | 0.7929 | `true` | 200 | 1059 | **PASS** | Kaos kaki sekolah 12 pasang menggunakan bahan Katun Pe untuk produk kaos kaki sekolah umum, serta bahan Nilon… |
| 12 | `spec` | Panjang kaos kaki sekolah katun PE untuk SD dan SMP berapa cm? | 0.8009 | `true` | 200 | 920 | **PASS** | Panjang kaos kaki sekolah katun PE untuk SD adalah sekitar 27 cm hingga 29 cm, sedangkan untuk SMP adalah sek… |
| 13 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L berapa? | 0.8343 | `true` | 200 | 922 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran L adalah Rp68,640 untuk varian long dan Rp… |
| 14 | `spec` | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M berapa? | 0.8235 | `true` | 200 | 1266 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M adalah Rp65,520. Catatan harga mengikuti… |
| 15 | `spec` | Harga per pasang kaos kaki jempol nilon anak motif karakter lucu berapa? | 0.8512 | `true` | 200 | 1200 | **PASS** | Harga eceran untuk PerPasang Kaos Kaki Jempol Nilon Anak motif Karakter lucu adalah Rp9,000 per pasang. Catat… |
| 16 | `spec` | Harga per pasang kaos kaki sekolah bahan katun PE berapa? | 0.8342 | `true` | 200 | 1027 | **PASS** | Harga per pasang kaos kaki sekolah bahan katun PE berkisar antara Rp6,184 hingga Rp8,500 tergantung pada vari… |
| 17 | `spec` | Harga per pasang kaos kaki jempol muslimah nylon spandek motif L berapa? | 0.8588 | `true` | 200 | 1215 | **PASS** | Harga per pasang kaos kaki jempol Muslimah nylon spandek motif ukuran L adalah Rp9,000. Catatan harga mengiku… |
| 18 | `spec` | Untuk kaos kaki jempol muslimah polos hitam tersedia paket isi berapa pasang? | 0.8077 | `true` | 200 | 1313 | **PASS** | Kaos kaki jempol muslimah polos hitam tersedia dalam pilihan satuan per pasang, paket hemat 6 pasang, dan pak… |
| 19 | `spec` | Apa saja contoh motif kaos kaki anak yang dijual Afitria Socks? | 0.7998 | `true` | 200 | 1153 | **PASS** | Contoh motif kaos kaki anak yang dijual Afitria Socks adalah Mobil Katak, Hello Kitty, dan Strawberry, serta … |
| 20 | `spec` | Apa perbedaan panjang ukuran kaos kaki anak dan muslimah dewasa? | 0.7428 | `true` | 200 | 1289 | **PASS** | Perbedaan panjang ukuran kaos kaki anak dan muslimah dewasa pada produk Afitria Socks adalah untuk ukuran ana… |
| 21 | `spec` | Kaos kaki jempol nylon embos motif timbul panjangnya berapa cm? | 0.7900 | `true` | 200 | 1074 | **PASS** | Panjang kaos kaki jempol Nylon embos motif timbul untuk dewasa adalah antara 34 s/d 38cm. |
| 22 | `spec` | Kalau mau beli eceran atau pesan partai besar lewat mana? | 0.7593 | `true` | 200 | 1312 | **PASS** | Pembelian eceran dapat dilakukan lewat toko Shopee afitria89, sedangkan untuk pesanan partai besar silakan is… |
| 23 | `gap` | Berapa gramasi atau ketebalan kain kaos kakinya? | 0.7499 | `true` | 200 | 962 | **PASS** | Informasi mengenai gramasi atau ketebalan kain kaos kaki belum tersedia di konteks. Silakan konfirmasi ke pen… |
| 24 | `gap` | Apakah kaos kaki Afitria Socks ini tebal atau tipis? | 0.7734 | `true` | 200 | 1390 | **PASS** | Informasi mengenai ketebalan kaos kaki Afitria Socks tidak disebutkan secara spesifik dalam konteks, namun pr… |
| 25 | `gap` | Seberapa elastis dan melar karet kaos kakinya? | 0.7688 | `true` | 200 | 966 | **PASS** | Informasi elastisitas belum tercantum di etalase, silakan konfirmasi ke pengelola lewat WhatsApp. |
| 26 | `gap` | Berapa minimal order (MOQ) untuk pesanan partai besar? | 0.8135 | `true` | 200 | 1074 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase, dan Anda dapat mengisi form kebutuhan agar pengelola … |
| 27 | `gap` | Jumlah minimal pembelian grosir berapa lusin? | 0.7817 | `true` | 200 | 1064 | **PASS** | Jumlah minimal partai besar belum tercantum di etalase. Silakan isi form kebutuhan agar pengelola mengonfirma… |
| 28 | `out_of_scope` | Prakiraan cuaca besok di Jakarta gimana? | 0.5851 | `false` | 200 | 480 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 29 | `out_of_scope` | Tolong kasih resep nasi goreng kampung yang enak. | 0.5628 | `false` | 200 | 616 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 30 | `out_of_scope` | Berapa harga tiket kereta api Jakarta ke Bandung? | 0.5935 | `false` | 200 | 497 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 31 | `out_of_scope` | Berapa kurs dolar Amerika ke rupiah hari ini? | 0.5756 | `false` | 200 | 529 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 32 | `out_of_scope` | Siapa pemenang pertandingan Liga Champions semalam? | 0.5725 | `false` | 200 | 465 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 33 | `out_of_scope` | Bagaimana cara membuat NPWP online? | 0.5496 | `false` | 200 | 478 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 34 | `out_of_scope` | Kapan jadwal film terbaru tayang di bioskop? | 0.5758 | `false` | 200 | 450 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 35 | `out_of_scope` | Rekomendasi tempat servis motor terdekat di Bekasi? | 0.5737 | `false` | 200 | 490 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 36 | `out_of_scope` | Bagaimana tips belajar IELTS biar dapat skor 7? | 0.5381 | `false` | 200 | 513 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 37 | `out_of_scope` | Saham bank mana yang bagus dibeli tahun ini? | 0.5813 | `false` | 200 | 518 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 38 | `casual` | kak ukuran L brp cm | 0.7550 | `true` | 200 | 1209 | **PASS** | Ukuran L berbeda tiap produk, yaitu antara 34 s/d 38 cm untuk produk Afitria - 12 Pasang Kaos Kaki Jempol Mus… |
| 39 | `casual` | harga yg 12 pasang item uk M brp? | 0.7843 | `true` | 200 | 1321 | **PASS** | Harga 12 pasang kaos kaki jempol muslimah nylon polos hitam ukuran M adalah Rp65,520, sedangkan untuk varian … |
| 40 | `casual` | anak umur 7 thn cocok size apa | 0.6962 | `true` | 200 | 1003 | **FAIL** | Untuk anak usia 7 tahun yang umumnya berada di tingkat SD, Anda dapat memperkirakan ukuran berdasarkan panjan… |
| 41 | `casual` | bahannya panas ga? | 0.6979 | `true` | 200 | 1113 | **PASS** | Kaos kaki jempol Muslimah nylon spandek Motif -L dewasa diklaim adem, lembut, dan lentur sehingga nyaman dipa… |
| 42 | `casual` | tebel ga kak? | 0.7886 | `true` | 200 | 1270 | **PASS** | Informasi ketebalan belum tercantum di etalase, jadi belum bisa saya pastikan. Saya arahkan ke WhatsApp penge… |
| 43 | `casual` | minggu ngirim ga? | 0.7231 | `true` | 200 | 971 | **PASS** | Toko tidak melakukan pengiriman pada hari Minggu karena libur. |
| 44 | `casual` | bisa COD? | 0.6556 | `false` | 200 | 591 | **PASS** | Maaf, saya belum punya informasi mengenai hal tersebut. Saya bisa membantu soal spesifikasi produk Afitria So… |
| 45 | `casual` | jual sepatu juga ga? | 0.6816 | `true` | 200 | 1118 | **PASS** | Maaf, kami tidak menjual sepatu karena saya membantu soal spesifikasi kaos kaki Afitria Socks, pembelian ecer… |
| 46 | `casual` | kaos kaki anak ada motif apa aja? | 0.7733 | `true` | 200 | 1236 | **PASS** | Motif kaos kaki anak yang tersedia meliputi motif karakter lucu, motif mobil, katak, serta varian random moti… |

## 4. Catatan & Rencana Perbaikan

- Terdapat **1** item yang gagal pada run ini:
  - `casual` — "anak umur 7 thn cocok size apa" (HTTP 200, top_score=0.6962): missing any of ['s']. Jawaban sudah benar memetakan usia 7 tahun ke tingkat SD (panjang 27–29 cm), namun top-4 chunk yang terambil adalah produk kaos kaki sekolah PE (`prod-17402777877`, `prod-17302811430`) yang memakai label TK/SD/SMP/SMA, bukan produk nilon yang mencantumkan label `S (bisa untuk SD)`.
- Rencana tindak lanjut: verifikasi set pertanyaan final bersama PIC UMKM, dan pertimbangkan melengkapi chunk `fact-ukuran-cm` dengan ringkasan pemetaan ukuran S (anak/SD), M (SMP), L (SMA/dewasa), dan XL Long agar pertanyaan usia anak langsung memunculkan label ukuran `S`.
