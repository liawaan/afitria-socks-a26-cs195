# Runbook Demo ke UMKM (PIC: Adi Ezra Anthoni) — 24–31 Desember 2026

Prinsip: demo memakai **MVP versi stabil**, di **ponsel**, dengan cadangan (screenshot/rekaman) kalau jaringan bermasalah.

## 1. Persiapan H-1

- [ ] Pastikan `AI_MODE` final (mock/real) dan sudah diuji.
- [ ] Catat tautan publik web + tautan layanan API di `docs/LINK-MATERIAL.md`.
- [ ] Siapkan ponsel uji dengan WhatsApp terpasang dan baterai penuh.
- [ ] Rekam alur utama sebagai video cadangan; simpan juga screenshot di `docs/evidence/`.

## 2. Pemanasan 15 menit sebelum sesi

```bash
curl -s https://<gateway>/api/v1/health
```

Harapkan `{"status":"ok",...}`. Hosting gratis (Render) bisa "tidur" — panggil berulang sampai bangun, JANGAN demo ke layanan yang belum bangun.

## 3. Skrip demo (8 langkah, ±5 menit)

1. Buka tautan web di ponsel → tunjukkan profil produsen (alamat workshop nyata, rating toko).
2. Gulir katalog → filter "Motif anak" → tunjukkan harga eceran.
3. Tanya asisten: "bahannya nilon ya?" → jawaban otomatis.
4. Tanya: "saya mau beli 2 pasang" → tombol ke Shopee muncul.
5. Tanya: "saya mau pesan 20 lusin" → tombol menuju form muncul.
6. Isi form (nama contoh, varian, 20 lusin) → tekan tombol → WhatsApp terbuka dengan draf pesan yang sudah terisi.
7. Tunjukkan kasus input salah sekali (lusin 0) → pesan kesalahan jelas, WhatsApp tidak terbuka.
8. Tutup dengan pembagian peran: eceran mandiri di Shopee, grosir terpilah lewat form.

## 4. Bila ada kendala

| Gejala | Tindakan |
|---|---|
| Layanan API belum bangun | tunggu 30–60 detik, ulangi `curl`, jelaskan sebagai batasan hosting gratis |
| WhatsApp tidak terbuka di perangkat | tekan "Salin pesan" lalu tempel manual ke chat pengelola |
| Jaringan mati | lanjutkan dengan screenshot/rekaman video yang sudah disiapkan |
| Asisten menjawab dari template (`degraded`) | sampaikan apa adanya: jawaban diambil dari basis pengetahuan produk |

## 5. Setelah sesi

- [ ] Catat feedback PIC ke tiga keranjang: **wajib diperbaiki** / **jika ada waktu** / **rekomendasi lanjutan**.
- [ ] Kirim ringkasan hasil demo ke PIC, minta koreksi bila ada catatan yang tidak sesuai.
- [ ] Pastikan PIC menerima instruksi **Final Survey** (hanya dapat diisi 24–31 Desember 2026).
- [ ] Simpan bukti demo + konfirmasi survey tanpa mempublikasikan data/identitas yang tidak diizinkan.

## 6. Menjalankan aplikasi sendiri (untuk peninjau)

```bash
# gateway
cd backend-gateway && npm ci && cp .env.example .env   # isi WA_NUMBER di .env lokal, jangan di-commit
npm run dev                                            # http://localhost:8080
# frontend
cd frontend && npm ci && npm run dev                   # http://localhost:5173
```

| Titik periksa | Alamat |
|---|---|
| Aplikasi (katalog, asisten, formulir grosir, angka toko) | `http://localhost:5173/` |
| Halaman profil toko | `http://localhost:5173/profil/` |
| Dokumentasi API yang bisa dicoba langsung | `http://localhost:8080/api/v1/docs/` |
| Angka toko mentah | `http://localhost:8080/api/v1/stats` |

Database lokal otomatis dibuat di `backend-gateway/data/app.db` pada boot pertama. Untuk menghapus
riwayat: hentikan server, hapus berkas itu, jalankan lagi.

## 7. Yang masih berjalan dengan mock, dan cara mengatakannya

| Bagian | Keadaan | Kalimat untuk PIC |
|---|---|---|
| Asisten AI | `AI_MODE=mock`: jawaban disusun dari basis pengetahuan katalog, bukan model | "Asistennya sementara menjawab dari data spesifikasi kami. Model AI dari tim lain sedang disambungkan, dan aplikasi sudah siap begitu alamat layanannya diberikan." |
| Dasbor Data Science | memakai angka etalase yang terverifikasi (13 angka, 3 ditandai belum) | "Angka di halaman ini kami hitung dari etalase Bapak/Ibu sendiri. Nanti ditambah analisis dari tim data." |
| Riwayat inferensi | sudah tersimpan di database sejak sekarang | "Setiap pertanyaan tercatat, jadi nanti bisa dilihat yang paling sering ditanyakan pembeli." |

Jangan menyebut bagian mock sebagai "sudah jalan" atau "AI kami". Sebut apa adanya.
