# Panduan Penggunaan Aplikasi Web & Asisten AI — Afitria Socks

**Untuk Pengelola UMKM Afitria Socks (Babelan, Bekasi)**  
Disusun oleh Tim Capstone Asah 2026 — **A26-CS195** (Full-Stack & Data Science)  
Versi 1.1 · Desember 2026

---

## 1. Tujuan Aplikasi

Website **Afitria Socks** dibuat untuk membantu pengelola mengurangi waktu membalas pertanyaan spesifikasi produk yang berulang di WhatsApp sekaligus memisahkan pembeli **eceran** dan **partai besar (grosir)** secara otomatis:

- **Pembeli Eceran** melihat katalog rekomendasi beserta kisaran harga dan langsung diarahkan ke etalase resmi Shopee `afitria89`.
- **Pembeli Partai Besar (Reseller / Toko)** mengisi formulir terstruktur sehingga pesan yang masuk ke WhatsApp pengelola sudah rapi (nama, varian, jumlah lusin, dan **Skor Prioritas Lead**).
- **Afitria AI** menjawab pertanyaan umum seputar bahan, ukuran, jam operasional, pembayaran, dan pengiriman berdasarkan data katalog publik Shopee `afitria89`, lalu menyerahkan kasus khusus/komplain langsung ke admin.

---

## 2. Alur Halaman Website

Halaman web dirancang satu halaman (*single-page*) yang ringan dan ramah layar ponsel (HP):

1. **Bagian Utama (Hero & Statistik Toko):** Menampilkan identitas produsen tangan pertama di Babelan, Bekasi, beserta angka ringkas toko khusus produk kaos kaki (`71.158+` unit terjual, rating `4,9 / 5`, `49` varian kaos kaki, `3,6 rb` pengikut).
2. **Gallery Produk & Rekomendasi (Analisis Data Science):**
   - Menampilkan **12 produk kaos kaki pilihan** hasil analisis katalog Shopee `afitria89` lengkap dengan label keunggulan (*Terlaris*, *Rating Tertinggi*, *Pilihan Muslimah*, *Favorit Anak*), bahan, info ukuran, dan kisaran harga.
   - Dilengkapi tombol filter kategori (**Semua**, **Muslimah**, **Anak**, **Sekolah**, **Pria/Harian**).
   - Klik kartu produk langsung membuka halaman produk asli di Shopee `afitria89`.
   - Di bawah galeri terdapat blok **Ringkasan Analisis Katalog & Spesifikasi** (3 temuan utama tim Data Science soal variasi isi paket, ketersediaan info ukuran, dan komposisi kategori).
3. **Cara Pemesanan:** Menjelaskan langkah ringkas **Cara 1: Beli Eceran (Shopee)** dan **Cara 2: Beli Partai Besar (Formulir → WhatsApp)**, ditambah tombol pintas membuka Afitria AI.
4. **Formulir Pesan Partai Besar:** Formulir validasi otomatis dengan 5 pilihan varian kaos kaki, kotak persetujuan privasi (UU PDP), pratinjau pesan WA, dan badge prioritas lead.
5. **Footer Operasional & Privasi:** Menampilkan jam layanan (**Senin–Sabtu, 08.00–16.00 WIB**; Minggu & hari besar libur), ketentuan kirim hari yang sama Shopee sebelum pukul **14.00 WIB**, tautan Google Maps/Shopee/Facebook, serta ringkasan privasi UU PDP.
6. **Tombol Melayang Afitria AI (Pojok Kanan Bawah):** Membuka jendela chat asisten produk dari bagian halaman mana saja.

---

## 3. Cara Membaca Pesanan Partai Besar & Skor Lead di WhatsApp

Saat calon pembeli grosir mengisi **Formulir Pesan Partai Besar** (nama, varian, jumlah lusin, dan mencentang persetujuan privasi), sistem menyusun pesan otomatis menuju WhatsApp pengelola seperti contoh berikut:

```text
Halo Afitria Socks, saya ingin pesan partai besar.

Nama: Toko Berkah
Varian: Sekolah (katun PE)
Jumlah: 25 lusin
Kategori Lead: Panas (Skor 7)

Mohon info ketersediaan dan estimasi pengiriman. Terima kasih.
```

### Arti Kategori Prioritas Lead (Membantu Admin Memilah Balasan)

| Kategori | Skor | Kriteria Volume | Saran Tindak Lanjut Admin |
|---|---:|---|---|
| **Panas** | **7** | **≥ 20 lusin** + varian jelas | Prioritaskan balasan cepat: cek stok produksi, tawarkan harga grosir terbaik & estimasi kirim. |
| **Hangat** | **4** | **5 – 19 lusin** + varian jelas | Balas sesuai antrean operasional: konfirmasi ketersediaan motif/warna dan harga lusinan. |
| **Dingin** | **1** | **1 – 4 lusin** (sampel/awal) | Tawarkan paket percobaan atau arahkan pembelian cepat melalui etalase Shopee bila lebih praktis. |

> **Catatan:** Website **tidak memproses pembayaran** dan **tidak mengunci stok otomatis**. Konfirmasi stok, harga akhir grosir, dan transaksi tetap dilakukan langsung oleh pengelola di WhatsApp.

---

## 4. Cara Kerja & Batasan Afitria AI

Di dalam jendela chat **Afitria AI**, pengunjung dapat memilih contoh pertanyaan 1-klik atau mengetik pertanyaan sendiri (maksimal 300 karakter):

- **Pertanyaan Spesifikasi (`tanya_produk`):** Dijawab berdasarkan katalog publik Shopee `afitria89` (bahan Nilon/Spandex/Katun PE, kisaran harga, ukuran yang tercatat, jam buka, pengiriman, metode bayar).
- **Niat Beli Eceran (`beli_eceran`):** Memunculkan tombol **Buka etalase Shopee**.
- **Niat Beli Grosir (`order_grosir`):** Memunculkan tombol **Isi formulir partai besar** yang langsung menggulir ke formulir.
- **Pertanyaan Singkat / Ambigu (`clarify`):** Misal hanya mengetik `"harga?"` → memunculkan 3 tombol cepat (*Tanya Produk*, *Beli Eceran*, *Pesan Partai Besar*).
- **Komplain, Retur, Custom/Sablon, atau Klik "Hubungi Admin" (`handoff`):** Langsung menampilkan tombol **Hubungi Admin via WhatsApp** beserta jam layanan **Senin–Sabtu, 08.00–16.00 WIB**.
- **Pertanyaan di Luar Topik Kaos Kaki (`decline`):** Ditolak secara sopan agar asisten tidak menjawab hal di luar usaha.

### Batasan Penting yang Perlu Diketahui Pengelola
1. **Bukan data stok real-time:** Informasi bersumber dari etalase publik Shopee `afitria89` dan dapat berubah sewaktu-waktu.
2. **Info yang belum ada di etalase tidak ditebak:** Pertanyaan soal gramasi/ketebalan pasti, tingkat elastisitas teknis, minimal order (MOQ) khusus, atau sablon/custom otomatis diserahkan ke admin.
3. **Mode Cadangan Otomatis:** Jika layanan AI/Gemini sedang padat atau lambat, sistem otomatis beralih ke jawaban basis pengetahuan lokal (ditandai label *"Mode cadangan katalog lokal"*) agar pelanggan tetap mendapat respons.

---

## 5. Privasi & Keamanan Data (UU PDP No. 27/2022)

- **Persetujuan Eksplisit:** Formulir partai besar tidak dapat dikirim sebelum pengunjung mencentang kotak persetujuan privasi (divalidasi baik di browser maupun di server).
- **Data yang Dicatat Server:** Log pesanan mencatat kode referensi, nama, varian, jumlah lusin, skor prioritas, dan waktu persetujuan — **tidak menyimpan nomor telepon pembeli**.
- **Penyamaran Otomatis (*Masking*):** Apabila pengunjung tidak sengaja mengetik nomor telepon, NIK 16 digit, atau alamat email di kolom chat, server otomatis menyamarkannya (`0812****890`, `b***@domain.com`) sebelum diteruskan ke layanan AI maupun disimpan ke log evaluasi.
- **Hak Koreksi / Penghapusan:** Pengunjung dapat meminta perbaikan atau penghapusan catatan pesanan dengan menghubungi pengelola melalui WhatsApp resmi atau chat Shopee `afitria89`.

---

## 6. Checklist Operasional & Penanganan Kendala

| Kondisi / Kendala | Langkah Penanganan |
|---|---|
| **WhatsApp tidak terbuka otomatis di HP pembeli** | Arahkan pembeli menekan tombol **Salin pesan** pada kotak pratinjau, lalu menempelkannya manual ke chat WhatsApp pengelola, atau klik tombol **Buka WhatsApp**. |
| **Respon pertama agak lambat (3–6 detik)** | Wajar pada hosting *free tier* (*cold start* setelah lama tidak dibuka). Permintaan berikutnya akan jauh lebih cepat (~0,4–1,5 detik). |
| **Ada perubahan harga / produk baru di Shopee** | Pembeli tetap melihat harga terbaru saat mengklik tautan produk ke Shopee `afitria89`. Untuk memperbarui daftar di web, tim teknis cukup menjalankan `npm run data:sync` dari dataset terbaru. |
| **Muncul pesan *"Terlalu banyak permintaan"*** | Sistem membatasi kiriman berulang terlalu cepat (*rate limit*) untuk mencegah spam. Tunggu ~1 menit lalu coba lagi. |
| **Nomor WhatsApp admin berubah** | Minta tim teknis memperbarui variabel lingkungan `WA_NUMBER` di dashboard hosting Vercel (tidak perlu mengubah kode sumber). |

---

*Dikelola bersama oleh UMKM Afitria Socks dan Tim Capstone Asah 2026 A26-CS195.*
