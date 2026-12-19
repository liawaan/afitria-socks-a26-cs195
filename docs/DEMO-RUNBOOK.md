# Runbook Demo ke UMKM (PIC: Adi Ezra Anthoni) — 24–31 Desember 2026

Prinsip: demo memakai **MVP versi stabil**, di **ponsel**, dengan cadangan (screenshot/rekaman) kalau jaringan bermasalah.

## 1. Persiapan H-1

- [ ] Pastikan `fix/fs-audit-final` & pembaruan tim AE sudah di-merge ke `main` dan ter-deploy di Vercel (`AI_MODE=real`).
- [ ] Jalankan `node backend-gateway/scripts/perf-test.mjs https://<gateway>.vercel.app --cold-start` dan catat hasil *cold start drill* ke `docs/TEST-LOG.md`.
- [ ] Siapkan ponsel uji dengan WhatsApp terpasang dan baterai penuh, serta cetak/bawa `docs/deliverables/Panduan Penggunaan Website Afitria Socks.pdf` dan `docs/DRAFT-IZIN-KATALOG.md` untuk ditandatangani PIC.
- [ ] Rekam alur utama sebagai video cadangan dan simpan screenshot kunci.

## 2. Pemanasan 15 menit sebelum sesi

```bash
curl -s https://<gateway>/api/v1/health
```

Harapkan `{"status":"ok","aiService":"up","version":"1.1.0"}`. Ketiga layanan (`afitria-ai`, `afitria-gateway`, `afitria-socks`) berjalan di **Vercel (Fluid Compute Free Tier)** — lakukan *pre-warm* 10 menit sebelum sesi dengan 1–2 permintaan agar cache dan koneksi Gemini hangat.

## 3. Skrip demo (8 langkah, ±5 menit)

1. Buka tautan web di ponsel → tunjukkan profil produsen & statistik kaos kaki (`71.158+` terjual, rating `4,9 / 5`, `49` varian kaos kaki).
2. Gulir ke **Gallery Produk & Rekomendasi** → klik filter kategori **"Anak"** → tunjukkan kartu produk rekomendasi DS lengkap dengan harga (`Rp9.000`, `Rp39.000 – Rp72.000`), bahan, badge, dan blok **Ringkasan Analisis Katalog (`#spesifikasi`)**.
3. Buka **Afitria AI** → tunjukkan disclaimer batasan asisten → klik cepat chip `"Bahannya apa?"` (1-klik kirim) → jawaban otomatis tampil.
4. Tanya: `"saya mau beli 2 pasang"` → tombol **Buka etalase Shopee** muncul; tunjukkan pula tombol pintas **Hubungi Admin** untuk eskalasi langsung.
5. Tanya: `"saya mau pesan 20 lusin"` → tombol **Isi formulir partai besar** muncul dan menggulir otomatis ke formulir.
6. Di **Formulir Pesan Partai Besar**, tunjukkan validasi gagal sekali (tanpa centang privasi UU PDP atau lusin `0`) → pesan error merah ber-kontras tinggi tampil, WhatsApp tidak terbuka.
7. Isi form lengkap (nama contoh, varian `Sekolah (katun PE)`, `25` lusin, **centang kotak persetujuan privasi**) → klik **Kirim** → tunjukkan badge **`Prioritas Lead: Panas (Skor 7)`** beserta alasannya dan draf pesan WhatsApp siap kirim.
8. Tutup dengan pembagian peran: eceran mandiri di Shopee, grosir terpilah otomatis lewat form + Skor Lead, serta serahkan `docs/deliverables/Panduan Penggunaan Website Afitria Socks.pdf` & `docs/DRAFT-IZIN-KATALOG.md`.

## 4. Bila ada kendala

| Gejala | Tindakan |
|---|---|
| Layanan API belum bangun (*cold start*) | tunggu 5–15 detik, ulangi `curl`, jelaskan sebagai batasan hosting gratis |
| WhatsApp tidak terbuka otomatis di perangkat | tekan **"Salin pesan"** atau klik tombol **"Buka WhatsApp"** di panel pratinjau |
| Jaringan mati | lanjutkan dengan screenshot/rekaman video cadangan |
| Asisten menampilkan badge *"Mode cadangan katalog lokal"* (`degraded`) | sampaikan apa adanya: jawaban diambil dari basis pengetahuan terverifikasi karena AI eksternal sedang padat |

## 5. Setelah sesi

- [ ] Catat feedback PIC ke tiga keranjang: **wajib diperbaiki** / **jika ada waktu** / **rekomendasi lanjutan**.
- [ ] Kirim ringkasan hasil demo ke PIC, minta koreksi bila ada catatan yang tidak sesuai.
- [ ] Pastikan PIC menerima instruksi **Final Survey** (hanya dapat diisi 24–31 Desember 2026).
- [ ] Simpan bukti demo + persetujuan tertulis katalog tanpa mempublikasikan data/identitas yang tidak diizinkan.

## 6. Menjalankan aplikasi sendiri (untuk peninjau)

```bash
# gateway
cd backend-gateway && npm ci && cp .env.example .env   # isi WA_NUMBER (10-15 digit) di .env lokal, jangan di-commit
npm run dev                                            # http://localhost:8080
# frontend
cd frontend && npm ci && npm run dev                   # http://localhost:5173
```

| Titik periksa | Alamat |
|---|---|
| Aplikasi single-page (Hero, Gallery DS ber-filter + `#spesifikasi`, Cara Pemesanan, Form Partai Besar, Pop-up Afitria AI) | `http://localhost:5173/` |
| Dokumentasi API Gateway (OpenAPI v1.1.0, 6 endpoint) | `http://localhost:8080/api/v1/docs/` |
| Rekomendasi & insight DS | `http://localhost:8080/api/v1/recommendations` |
| Statistik toko terverifikasi (khusus kaos kaki) | `http://localhost:8080/api/v1/stats` |
| Dokumentasi Swagger AI Service (FastAPI) | `http://localhost:8000/docs` |

Database lokal otomatis dibuat di `backend-gateway/data/app.db` pada operasi DB pertama. Untuk mereset riwayat: hentikan server, hapus berkas itu, jalankan lagi.

## 7. Status integrasi & transparansi saat demo (Diperbarui 17 Desember 2026)

| Bagian | Keadaan Aktual | Kalimat untuk PIC |
|---|---|---|
| Katalog & Rekomendasi DS | 49 produk khusus kaos kaki (tanpa Hanger/aksesoris) dan 12 rekomendasi DS + 3 insight terpasang di web lewat `/api/v1/recommendations`. | "Katalog web hanya menampilkan produk kaos kaki dan sudah dilengkapi filter kategori serta kisaran harga dari etalase Shopee Bapak." |
| Asisten AI (`AI_MODE=real`) | Terhubung penuh ke FastAPI (Intent Classifier + RAG FAISS & Gemini API), mendukung multi-intent, `clarify`, `handoff`, tombol Hubungi Admin, disclaimer permanen, dan fallback lokal otomatis. | "Asisten ini menjawab otomatis dari data etalase Shopee Afitria Socks. Untuk info yang belum ada di etalase atau komplain, sistem langsung mengarahkan ke WhatsApp Bapak." |
| Form Partai Besar & UU PDP | Validasi 5 varian + wajib centang persetujuan privasi (`consent: true` di FE & BE) + Skor Lead (`Panas`/`Hangat`/`Dingin`) + alasan skor. | "Pembeli grosir langsung terpilah prioritasnya berdasarkan jumlah lusin dan pesan WA otomatis tersusun rapi." |
| Riwayat inferensi & privasi | Tersimpan di database (`assistant_logs` & `leads`) dengan masking otomatis nomor telepon, NIK 16 digit, dan email sebelum keluar ke layanan AI maupun DB. | "Nomor telepon atau data pribadi pembeli yang tidak sengaja diketik di chat otomatis disamarkan sebelum diproses AI dan dicatat server." |

Sampaikan keterbatasan sistem secara jujur (data berasal dari etalase publik Shopee, tanpa pembayaran otomatis di web, dan bukan WhatsApp Cloud API berbayar).
