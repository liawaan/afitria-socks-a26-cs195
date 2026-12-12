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

Harapkan `{"status":"ok","aiService":"up",...}`. Ketiga layanan (`afitria-ai`, `afitria-gateway`, `afitria-socks`) berjalan di **Vercel (Fluid Compute Free Tier)** — lakukan *pre-warm* 10 menit sebelum sesi dengan 1–2 permintaan agar cache dan koneksi Gemini hangat.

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
| Aplikasi single-page (Hero, Gallery Produk, Cara Pemesanan, Form Partai Besar, Pop-up Afitria AI) | `http://localhost:5173/` |
| Dokumentasi API Gateway yang bisa dicoba langsung | `http://localhost:8080/api/v1/docs/` |
| Dokumentasi Swagger AI Service (FastAPI) | `http://localhost:8000/docs` |
| Angka toko mentah | `http://localhost:8080/api/v1/stats` |

Database lokal otomatis dibuat di `backend-gateway/data/app.db` pada boot pertama. Untuk menghapus
riwayat: hentikan server, hapus berkas itu, jalankan lagi.

## 7. Status integrasi & transparansi saat demo (Diperbarui 13 Desember 2026)

| Bagian | Keadaan Aktual | Kalimat untuk PIC |
|---|---|---|
| Asisten AI (`AI_MODE=real`) | Sudah terhubung penuh ke FastAPI (Intent Classifier + RAG FAISS & Gemini API) di Vercel, lengkap dengan jalur `clarify`, `handoff`, dan fallback template otomatis jika AI lambat/limit. | "Asisten ini menjawab otomatis dari data etalase Shopee Afitria Socks. Untuk info yang belum ada di etalase atau komplain, sistem langsung mengarahkan ke WhatsApp Bapak." |
| Form Partai Besar | Dilengkapi validasi input, kotak persetujuan privasi (UU PDP), dan skor prioritas lead (`Panas`/`Hangat`/`Dingin`). | "Pembeli grosir langsung terpilah prioritasnya berdasarkan jumlah lusin dan pesan WA otomatis tersusun rapi." |
| Riwayat inferensi & privasi | Tersimpan di database (`assistant_logs` & `leads`) dengan masking nomor telepon otomatis. | "Nomor telepon pembeli yang tidak sengaja diketik di chat otomatis disamarkan di log server." |

Sampaikan keterbatasan sistem secara jujur (data berasal dari etalase publik Shopee, tanpa pembayaran otomatis di web, dan bukan WhatsApp Cloud API berbayar).
