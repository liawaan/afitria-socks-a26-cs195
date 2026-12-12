# Sumber Data — A26-CS195 (MVP Afitria Socks)

Semua data yang dipakai aplikasi ini berasal dari sumber di bawah. Tidak ada angka, spesifikasi, atau testimoni yang dikarang.

| Sumber | Jenis | Diambil kapan | Dipakai untuk | Batasan |
|---|---|---|---|---|
| Etalase publik Shopee `afitria89` (https://shopee.co.id/afitria89) | Publik | 8 November 2026 (harvest read-only, tanpa login otomatis, tanpa add-to-cart) | `backend-gateway/src/data/catalog.json` — 47 dari 54 listing (harga eceran, judul, tautan produk) | Hanya data katalog publik, untuk keperluan akademik Capstone Asah 2026. 7 listing belum terindeks (bot-wall/captcha saat harvest) — bukan berarti produknya tidak ada. |
| Deskripsi produk & halaman toko Shopee | Publik | 8 November 2026 | Basis pengetahuan fakta (`backend-gateway/src/data/knowledge.json`): bahan nilon, jam operasional Senin–Sabtu 08.00–16.00 WIB, pemrosesan pesanan sebelum 14.00 | Angka ketebalan, elastisitas, dan panjang cm seluruh varian **belum** ada di etalase → ditandai "belum dikonfirmasi PIC", bukan ditebak. |
| Profil Google Maps "PRODUSEN KAOSKAKI AFITRIA BEKASI" | Publik | 8 November 2026 | Seksi profil produsen (alamat workshop) | Hanya informasi alamat/profil publik. |
| Wawancara PIC UMKM (Adi Ezra Anthoni), 24 Oktober 2026 + dokumen use case yang dikonfirmasi 25 Oktober 2026 | Izin PIC | 24–25 Oktober 2026 | Rumusan masalah, alur utama 4 intent, cakupan MVP | Tidak ada data pelanggan atau data finansial internal. |
| Nomor WhatsApp pengelola | Izin PIC | dari PIC / Project Plan | Tujuan Click-to-WhatsApp (dibuat server) | **Tidak** disimpan di repositori; hanya di `.env` lokal dan environment hosting. |
| Dataset teks sintetis 4 intent (dibuat tim DS) | Sintetis (buatan tim) | Minggu 1 implementasi | Pelatihan/uji model intent (`data/class_intent.csv`, 1.500 baris) | Diberi label jelas sebagai data buatan; tanpa data pribadi pelanggan. |
| Set Uji Beku / *Frozen Test Set* (dibuat tim FS — non-pembuat model) | Sintetis & kasual buatan tim | 13 Desember 2026 | Evaluasi akhir satu kali pakai (`ai-service/eval/frozen_intent_test.csv` 160 soal & `frozen_rag_test.json` 110 soal) | Digunakan sebagai pengganti pesan WA internal yang tidak dipublikasikan; berlabel jelas dan dilarang dipakai untuk pelatihan model. |

## Catatan penanganan gap data

1. Atribut yang tidak ada di etalase (ketebalan pasti/gsm, elastisitas, MOQ resmi, diskon bertingkat, kapasitas produksi, custom/sablon) tidak ditebak oleh AI; asisten mengarahkan pertanyaan tersebut ke Form Partai Besar atau WhatsApp pengelola.
2. Nomor telepon yang mungkin diketik pengunjung pada chat atau form otomatis di-masking (`0812****890`) sebelum disimpan ke log/database server (`backend-gateway/src/services/privacy.ts`).
3. Perubahan angka katalog wajib lewat `node scripts/build-catalog.mjs` (regenerasi dari berkas harvest), bukan edit manual.
