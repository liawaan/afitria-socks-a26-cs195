# Catatan Pengujian — A26-CS195 (MVP Afitria Socks)

Aturan: kolom **hasil** hanya diisi setelah perintah benar-benar dijalankan, apa adanya (bukan prediksi). Baris tanpa hasil = belum diuji.

## 1. Unit & kontrak (otomatis)

| Tanggal | Fitur | Skenario | Alat | Hasil | Status | PJ |
|---|---|---|---|---|---|---|
| 2026-11-17 | Katalog (data) | 47 item unik, harga > 0, tautan hanya ke toko resmi, ≥3 varian grosir | `cd backend-gateway && npx vitest run tests/catalog.test.ts` | `3 passed` | LULUS | Arizal |
| 2026-11-17 | Gateway: katalog tersaji | 47 item + varian lewat `GET /api/v1/catalog` | `npm test` (supertest) |  |  | Arizal |
| 2026-11-17 | Gateway: routing WhatsApp | pesan terisi nama/varian/lusin, tautan `wa.me` ter-encode | `npm test` (supertest) |  |  | Arizal |
| 2026-11-17 | Gateway: validasi form | nama kosong/1 huruf, lusin 0/negatif/1,5/huruf/501, varian tak dikenal → 400 + pesan per field | `npm test` (supertest) |  |  | Arizal |
| 2026-11-17 | Gateway: asisten (mock) | tanya produk / beli eceran / order grosir / lainnya → intent + action benar | `npm test` (supertest) |  |  | Arizal |
| 2026-11-17 | Frontend: filter & format harga | filter varian + pencarian + `Rp 40.000` | `cd frontend && npx vitest run` |  |  | Arizal |
| 2026-11-17 | Frontend: validasi form | matriks sama dengan server, di klien | `cd frontend && npx vitest run` |  |  | Arizal |

## 2. Uji fungsional manual (ponsel & desktop)

| Tanggal | Fitur | Skenario | Perangkat/jaringan | Hasil | Status | PJ |
|---|---|---|---|---|---|---|
|  | Halaman & katalog responsif | buka di 320/375/414/768/1024/1440 px, tanpa scroll horizontal | emulasi + ponsel asli |  |  | Arizal |
|  | Target sentuh | tidak ada tombol/tautan < 44 px | emulasi |  |  | Arizal |
|  | Widget asisten | "bahannya nilon?" → jawaban; "saya mau beli 2 pasang" → tombol Shopee; "pesan 20 lusin" → tombol form; pertanyaan di luar konteks → penolakan sopan | ponsel |  |  | Arizal |
|  | Tautan Shopee | membuka halaman toko resmi afitria89 | ponsel |  |  | Arizal |
|  | Form partai besar (jalan bahagia) | isi nama/varian/lusin → WhatsApp terbuka dengan draf pesan terstruktur | ponsel |  |  | Arizal |
|  | Form partai besar (data salah) | nama kosong, lusin 0 → ditolak dengan pesan jelas; WhatsApp TIDAK terbuka | ponsel |  |  | Arizal |
|  | Fallback salin pesan | tombol "Salin pesan" mengisi clipboard saat WhatsApp tidak tersedia/terblokir | desktop |  |  | Arizal |
|  | Alur utama end-to-end | tautan → profil → katalog → asisten → jalur eceran → jalur grosir | ponsel, jaringan berbeda |  |  | Arizal |

## 3. Indikator terukur (Playbook)

| Tanggal | Indikator | Cara ukur | Hasil | Status | PJ |
|---|---|---|---|---|---|
|  | ≥80% skenario pertanyaan PIC terjawab sesuai konteks | daftar pertanyaan PIC + tabel benar/salah |  |  | FS + AE |
|  | Waktu respons < 3 detik | 20 pertanyaan lewat gateway, catat `time_total` (median + maks) |  |  | FS |
|  | 10 pertanyaan di luar konteks ditolak sopan | 1) cuaca 2) resep nasi goreng 3) tiket kereta 4) jadwal bioskop 5) kurs dolar 6) servis motor 7) lowongan guru 8) hasil bola 9) daftar NPWP 10) belajar IELTS |  |  | FS |

## 4. Gerbang mutu desain

| Tanggal | Gerbang | Hasil | Status | PJ |
|---|---|---|---|---|
|  | Hallmark 58-gate slop test |  |  | Arizal |
|  | Anti-slop PASS/FAIL report |  |  | Arizal |
|  | Kebocoran rahasia: `git ls-files \| grep -E '(^\|/)\.env$'` kosong + tidak ada nomor WA di git |  |  | Arizal |

## 5. Akses publik

| Tanggal | Skenario | Hasil | Status | PJ |
|---|---|---|---|---|
|  | `curl -s https://<gateway>/api/v1/health` dari jaringan luar |  |  | Arizal |
|  | Buka web publik dari ponsel, jaringan berbeda (bukan Wi-Fi rumah) |  |  | Arizal |
