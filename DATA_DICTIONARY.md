# DATA DICTIONARY
## Capstone Project – Afitria Socks

## 1. Dataset Overview

Dokumentasi ini menjelaskan struktur dataset yang digunakan dalam pengembangan Capstone Project Afitria Socks. Dataset terdiri dari tiga bagian utama, yaitu data katalog produk, data variasi produk, dan data klasifikasi intent pelanggan.

| Dataset | Jumlah Baris | Jumlah Kolom |
|---|---:|---:|
| Products | 51 | 21 |
| Products Details | 400 | 5 |
| Class Intent | 1.500 | 3 |
| **Total** | **1.951** | **29** |

## 2. Data Source

Dataset yang digunakan dalam proyek ini terdiri dari dua sumber utama:

1. **Katalog Produk Shopee Afitria Socks:** Data produk dan variasinya dikumpulkan dari informasi katalog publik toko Afitria Socks di Shopee. Data tersebut kemudian melalui proses data cleaning dan wrangling hingga menghasilkan dataset final.
2. **Dataset Class Intent:** Dataset sintetis yang disusun oleh tim untuk merepresentasikan berbagai kemungkinan pertanyaan pelanggan beserta label intent. Dataset ini digunakan sebagai data pendukung pengembangan sistem klasifikasi intent.

### 2.1 Metadata Sumber Katalog

Metadata berikut menjelaskan asal-usul dan proses pengumpulan data katalog produk yang digunakan dalam proyek.

| Metadata | Keterangan |
|---|---|
| Nama Sumber | Katalog Produk Afitria Socks |
| Platform | Shopee |
| Nama Toko | Afitria Socks |
| Username Toko | `afitria89` |
| Tanggal Pengambilan Data | 10–19 November 2026 |
| Metode Pengumpulan | Pengumpulan data secara manual berdasarkan informasi produk yang tersedia secara publik pada katalog Shopee. |
| Format Data | CSV |
| Proses Pengolahan | Data cleaning, data wrangling, transformasi data, dan exploratory data analysis (EDA) menggunakan Python. |
| Tujuan Pengumpulan | Menyediakan data katalog produk untuk mendukung analisis informasi produk dan pengembangan fitur pada aplikasi Afitria Socks. |

Data katalog yang dikumpulkan mencakup informasi identitas produk, nama produk, deskripsi, bahan, harga, stok, jumlah produk terjual, rating, ulasan, kategori, variasi, gambar, dan informasi pengiriman.

### 2.2 Metadata Dataset Class Intent

Dataset `class_intent` merupakan dataset sintetis yang disusun oleh tim untuk mendukung pengembangan sistem klasifikasi intent pada chatbot.

| Metadata | Keterangan |
|---|---|
| Sumber | Disusun secara internal oleh tim A26-CS195. |
| Metode Penyusunan | Penyusunan contoh pertanyaan secara sintetis berdasarkan kebutuhan dan kategori intent chatbot. |
| Format Data | CSV |
| Tujuan | Digunakan sebagai data pendukung pengembangan dan pengujian sistem klasifikasi intent. |

Dataset ini tidak berasal dari riwayat percakapan pelanggan yang sebenarnya.

### 2.3 Keterbatasan Sumber Data

Penggunaan data katalog produk memiliki beberapa keterbatasan yang perlu diperhatikan:

1. Data katalog merupakan hasil pengambilan pada periode tertentu sehingga informasi harga, stok, jumlah terjual, rating, dan variasi dapat berubah sewaktu-waktu mengikuti pembaruan pada Shopee.
2. Data hanya mencakup informasi produk yang tersedia dan dapat diakses secara publik pada katalog toko Afitria Socks.
3. Informasi spesifikasi produk, seperti bahan, ukuran, warna, dan jumlah pasang, tidak selalu dicantumkan secara lengkap atau konsisten oleh penjual.
4. Informasi jumlah produk terjual mengikuti format tampilan pada platform, misalnya `4000+`, sehingga diperlukan proses konversi untuk memperoleh representasi numerik dalam analisis.
5. Data yang dikumpulkan tidak mencakup informasi internal toko, seperti keseluruhan transaksi, identitas pelanggan, dan riwayat pembelian.
6. Dataset `class_intent` bersifat sintetis sehingga belum sepenuhnya merepresentasikan variasi pertanyaan pelanggan dalam penggunaan chatbot secara nyata.

### 2.4 Referensi Izin Tertulis

Penggunaan data katalog dalam proyek ini perlu memperhatikan persetujuan dari pemilik usaha. Informasi mengenai izin penggunaan data dicatat sebagai berikut.

| Metadata | Keterangan |
|---|---|
| Pemilik Sumber Data | Afitria Socks |
| Pihak Pemberi Izin | Adi Ezra Anthoni |
| Bentuk Persetujuan | Izin secara langsung (lisan) pada saat wawancara + draft persetujuan tertulis siap tanda tangan |
| Tanggal Persetujuan | 24 Oktober 2026 (draft tertulis: `docs/DRAFT-IZIN-KATALOG.md`) |
| Referensi Dokumen Izin | https://youtu.be/kA8EozUXq_o?si=6p1gpaBTRmKWD6sP · `docs/DRAFT-IZIN-KATALOG.md` |


## 3. Data Dictionary

### 3.1 Products

Dataset Products berisi informasi katalog produk Afitria Socks, termasuk identitas produk, deskripsi, bahan, harga, stok, penjualan, rating, kategori, variasi, gambar, dan informasi pengiriman.

**Dimensi:** 51 baris × 21 kolom.

| Nama Kolom | Tipe Data | Deskripsi |
|---|---|---|
| `id_produk` | object | Identitas produk pada katalog Shopee. |
| `shop_id` | int64 | Identitas toko penjual di Shopee. |
| `nama_produk` | object | Nama atau judul produk yang ditampilkan pada katalog. |
| `url` | object | Tautan halaman produk di Shopee. |
| `merek` | object | Merek produk. |
| `deskripsi` | object | Deskripsi produk sebagaimana tersedia pada sumber data. |
| `clean_deskripsi` | object | Deskripsi produk yang telah melalui proses pembersihan teks. |
| `bahan` | object | Informasi bahan produk dari data sumber. |
| `clean_bahan` | object | Informasi bahan yang telah dibersihkan dan diseragamkan. |
| `harga_min` | int64 | Harga minimum produk berdasarkan variasi yang tersedia. |
| `harga_max` | int64 | Harga maksimum produk berdasarkan variasi yang tersedia. |
| `stok` | int64 | Jumlah stok produk yang tercatat pada sumber data. |
| `terjual` | object | Informasi jumlah produk terjual dalam format tampilan sumber, misalnya `4000+`. |
| `terjual_numeric` | int64 | Jumlah produk terjual dalam format numerik hasil konversi dari kolom `terjual`. |
| `rating` | float64 | Nilai rating produk. |
| `total_ulasan` | int64 | Jumlah ulasan yang tercatat untuk produk. |
| `lokasi_pengiriman` | object | Lokasi asal pengiriman produk. |
| `kategori` | object | Kategori produk sebagaimana tercantum pada katalog. |
| `variasi` | object | Informasi variasi produk, seperti jumlah pasang, warna, bahan, dan ukuran. |
| `gambar` | object | URL gambar produk yang tersedia pada sumber data. |
| `info_pengiriman` | object | Informasi atau ketentuan pengiriman produk. |

### 3.2 Products Details

Dataset Products Details berisi informasi setiap variasi produk, termasuk harga sebelum diskon, persentase diskon, dan harga setelah diskon. Dataset ini memiliki keterkaitan dengan Products melalui kolom `id_produk`.

**Dimensi:** 400 baris × 5 kolom.

| Nama Kolom | Tipe Data | Deskripsi |
|---|---|---|
| `id_produk` | object | Identitas produk yang menghubungkan variasi dengan dataset Products. |
| `variasi` | object | Nama atau spesifikasi variasi produk, seperti jumlah pasang, bahan, warna, dan ukuran. |
| `harga_asli` | int64 | Harga produk sebelum diskon dalam Rupiah. |
| `diskon` | float64 | Besaran diskon dalam bentuk desimal. Contoh: `0.22` menunjukkan diskon sebesar 22%. |
| `harga_diskon` | int64 | Harga produk setelah diskon dalam Rupiah. |

### 3.3 Class Intent

Dataset Class Intent merupakan dataset sintetis yang dibuat oleh tim. Dataset ini berisi berbagai contoh pertanyaan pelanggan beserta label intent yang menunjukkan maksud atau tujuan dari pertanyaan tersebut. Dataset digunakan sebagai data pendukung pengembangan sistem klasifikasi intent.

**Dimensi:** 1.500 baris × 3 kolom.

| Nama Kolom | Tipe Data | Deskripsi |
|---|---|---|
| `id` | object | Identitas unik setiap data pertanyaan. |
| `pertanyaan` | object | Contoh teks pertanyaan atau pernyataan pelanggan yang disusun oleh tim. |
| `intent` | object | Label yang menunjukkan kategori maksud atau tujuan pelanggan. |

Contoh nilai pada kolom `intent` adalah `beli_eceran`.

## 4. Data Relationship

Hubungan antara dataset Products dan Products Details menggunakan kolom `id_produk`.

- Satu produk pada Products dapat memiliki beberapa variasi pada Products Details.
- Kolom `id_produk` digunakan sebagai penghubung untuk mengidentifikasi variasi yang termasuk dalam produk tertentu.
- Dataset Class Intent berdiri sebagai dataset pertanyaan sintetis dan label intent untuk kebutuhan klasifikasi.

## 5. Data Type Summary

| Dataset | Object | Integer | Float |
|---|---:|---:|---:|
| Products | 14 | 6 | 1 |
| Products Details | 2 | 2 | 1 |
| Class Intent | 3 | 0 | 0 |

## 6. Data Quality Notes

Berdasarkan pemeriksaan struktur DataFrame menggunakan `info()`:

- Dataset Products memiliki 51 baris dan 21 kolom tanpa nilai null.
- Dataset Products Details memiliki 400 baris dan 5 kolom tanpa nilai null.
- Dataset Class Intent memiliki 1.500 baris dan 3 kolom tanpa nilai null.

Tidak adanya nilai null tidak otomatis menunjukkan bahwa seluruh informasi produk sudah lengkap. Beberapa informasi seperti ukuran atau jumlah pasang dapat saja tidak tercantum secara eksplisit dalam variasi produk atau belum berhasil diidentifikasi melalui proses ekstraksi.

## 7. Notes

- Dataset Products dan Products Details merupakan hasil akhir dari proses data cleaning dan wrangling.
- Kolom `terjual` mempertahankan informasi penjualan dalam format tampilan sumber, sedangkan `terjual_numeric` menyediakan representasi numerik untuk keperluan analisis.
- Kolom `clean_deskripsi` dan `clean_bahan` menyimpan hasil pembersihan informasi teks.
- Kolom `harga_min` dan `harga_max` pada Products merepresentasikan rentang harga produk berdasarkan variasi yang tersedia.
- Nilai `diskon` disimpan dalam bentuk desimal, bukan persentase bilangan bulat.
- Dataset Class Intent merupakan data sintetis sehingga tidak dapat dianggap sebagai representasi langsung seluruh pola percakapan pelanggan aktual.
- Informasi katalog dapat berubah mengikuti pembaruan produk dan kondisi toko di Shopee.
