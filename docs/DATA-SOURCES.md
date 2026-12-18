# Sumber Data — A26-CS195 (MVP Afitria Socks)

Semua data yang dipakai aplikasi ini berasal dari sumber di bawah. Tidak ada angka, spesifikasi, atau testimoni yang dikarang.

| Sumber | Jenis | Diambil kapan | Dipakai untuk | Batasan |
|---|---|---|---|---|
| Etalase publik Shopee `afitria89` (https://shopee.co.id/afitria89) → dataset bersih DS (`data/products.csv`, `data/products_details.csv`) | Publik (read-only) | 10–19 November 2026 (diperbarui DS 7 Desember 2026) | `backend-gateway/src/data/catalog.json` (49 produk khusus kaos kaki; item non-kaos-kaki seperti hanger, plastik bungkus, dan manset disaring sesuai arahan PIC 2 Des 2026), `store-facts.json`, dan indeks RAG `ai-service` | Hanya data katalog publik untuk keperluan akademik Capstone Asah 2026. Harga & stok dapat berubah mengikuti etalase Shopee terkini. |
| Rekomendasi kurasi tim Data Science (`data/rekomendasi.json`) | Olahan publik | 7 Desember 2026 | Endpoint `GET /api/v1/recommendations`, Gallery Produk ber-filter kategori & harga, serta blok `#spesifikasi` (3 insight katalog) | Merangkum 12 produk kaos kaki pilihan across 4 kategori (`Muslimah`, `Anak`, `Sekolah`, `Pria/Harian`); 6 produk secara jujur menandai `size_info` belum tercantum pada data variasi. |
| Deskripsi produk & halaman toko Shopee (`knowledge/knowledge.json`, `backend-gateway/src/data/knowledge.json`) | Publik | November–Desember 2026 | Basis pengetahuan fakta toko: bahan Nilon/Spandex & Katun PE, panduan ukuran cm yang terdokumentasi, jam operasional Senin–Sabtu 08.00–16.00 WIB, pengiriman, dan metode pembayaran Shopee | Ketebalan/gramasi, elastisitas teknis, MOQ khusus, dan stok real-time **tidak** ditebak → diarahkan ke WhatsApp pengelola atau Form Partai Besar. |
| Profil Google Maps "PRODUSEN KAOSKAKI AFITRIA BEKASI" | Publik | 8 November 2026 | Seksi profil produsen & footer (alamat workshop Babelan, Bekasi) | Hanya informasi alamat/profil publik. |
| Wawancara PIC UMKM (Adi Ezra Anthoni), 24 Oktober 2026 + draft persetujuan tertulis (`docs/DRAFT-IZIN-KATALOG.md`) | Izin PIC | 24 Oktober 2026 (draft tertulis disiapkan 17 Desember 2026) | Rumusan masalah, alur utama 4 intent, cakupan MVP, dan izin penggunaan data katalog publik | Tidak ada data pelanggan pribadi atau data keuangan internal. |
| Nomor WhatsApp pengelola | Izin PIC | dari PIC / Project Plan | Tujuan Click-to-WhatsApp (disusun di sisi server) | **Tidak** disimpan di repositori; hanya di `.env` lokal dan environment hosting (`WA_NUMBER`, wajib 10–15 digit). |
| Dataset teks sintetis intent (dibuat tim DS: `data/class_intent.csv`) | Sintetis (buatan tim) | Minggu 1–3 implementasi | Pelatihan/uji model intent (`1.500` baris, 11 kelas internal yang dipetakan ke 4 label kontrak gateway) | Diberi label jelas sebagai data buatan; tanpa data pribadi pelanggan. |
| Set Uji Beku / *Frozen Test Set* (dibuat tim FS — non-pembuat model) | Sintetis & kasual buatan tim | 13 Desember 2026 | Evaluasi akhir satu kali pakai (`ai-service/eval/frozen_intent_test.csv` 160 soal & `frozen_rag_test.json` 110 soal) | Digunakan sebagai pengganti pesan WA internal yang tidak dipublikasikan; berlabel jelas dan dilarang dipakai untuk pelatihan model. |

## Catatan penanganan gap data & privasi (UU PDP No. 27/2022)

1. Atribut yang tidak ada di etalase (ketebalan pasti/gsm, elastisitas teknis, MOQ resmi, diskon bertingkat, kapasitas produksi, custom/sablon) tidak ditebak oleh AI; asisten mengarahkan pertanyaan tersebut ke Form Partai Besar atau WhatsApp pengelola.
2. Nomor telepon, NIK 16 digit, dan alamat email yang mungkin diketik pengunjung pada chat otomatis di-masking (`0812****890`, `b***@domain.com`) **sebelum** diteruskan ke layanan AI eksternal maupun disimpan ke log server (`backend-gateway/src/services/privacy.ts`).
3. Formulir partai besar mewajibkan persetujuan eksplisit (`consent: true`) di sisi browser maupun server sebelum mencatat ringkasan pesanan & skor lead ke database `leads`.
4. Perubahan angka katalog, statistik toko, dan rekomendasi DS wajib dilakukan lewat `cd backend-gateway && npm run data:sync`, bukan edit manual.
