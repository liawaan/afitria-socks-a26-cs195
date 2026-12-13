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
