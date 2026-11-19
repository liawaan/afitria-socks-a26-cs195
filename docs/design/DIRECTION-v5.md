# Arah v5 — profil & popularitas toko

**Keputusan pemilik (18 November 2026):** halaman tidak lagi menampilkan galeri foto produk.
Yang diceritakan: seberapa populer toko ini — unit terjual, rating, jumlah varian, pengikut,
harga, jam buka, lokasi.

**Alasan v4 berhenti (terukur, bukan selera):** `consistency` 43 FAIL / 66 WARN; dua kartu berisi
*size chart* dan banner promo; judul listing terpotong di tengah kata.

**Referensi:** Behance 175747499 "Digital Marketing Agency" (Nabeel Ahmad, 20 Jul 2023) — diambil
urutan section, satu klaim besar di layar pertama, ground putih + satu aksen jenuh, whitespace lebar.
Dibuang: empat kartu ikon sejajar, testimoni berbintang, ilustrasi karakter stok, band CTA oranye penuh.

**Satu kalimat arah:** etalase yang membanggakan jumlah, bukan foto — satu angka besar di layar
pertama, lalu daftar bukti yang bisa diperiksa.

**Aturan angka:** tidak ada satu pun angka yang diketik tangan di HTML. Semua berasal dari
`design/data/store-facts.json` yang dihitung `design/tools/store_facts.py` dari
`afitria-capstone/data/raw/products-index.json` (panen 8 November 2026). Angka yang belum punya bukti
masuk daftar `unverified`, ditandai `*` di halaman dan dijelaskan di blok `#catatan-angka`.

---

## Token

Deal: `start.mjs deal --page service --trade retail --axis` → palet `white-signal-red`, tipe `red-hat`,
radius `soft`. Diambil **yang pertama** untuk keduanya.

Nilai `:root` disalin dari keluaran `start.mjs css` (18 Nov 2026), dengan **satu perubahan yang
disengaja**: `--p-muted` dinaikkan dari `#6b6b6b` (kontras 5,33:1) ke `#4a4a4a` (8,5:1), karena gate
kit menuntut 7:1 untuk teks isi. Jalankan ulang `start.mjs css` kalau token lain berubah.

## Foto

Tiga foto dipakai, semuanya **milik pemilik usaha** dari listing Shopee-nya sendiri (panen 8 Nov 2026),
dikecilkan ke 800 px dan disimpan ulang (54–123 kB) di `docs/design/previews/assets/img/store/`:

| Berkas | Asal listing | Alasannya |
|---|---|---|
| `varian.jpg` | `2055358666` | menunjukkan rentang warna → menopang klaim "47 varian" |
| `motif.jpg` | `7062964666` | motif campur → menopang baris terlaris "campur motif" |
| `lusin.jpg` | `1986083913` | listing kemasan per lusin → menopang cerita partai besar |

Setiap foto dipilih setelah diperiksa dengan mata (bukan dari nama berkas): yang berisi *size chart*,
banner promo, atau angka diskon ditolak. Ini pelajaran langsung dari kegagalan v4.

Alasan foto tetap ada padahal arahnya "bukan foto produk": gate kit menuntut **setiap section punya
visual** (`no-visual` FAIL). Tiga foto di sini adalah **bukti klaim**, bukan galeri produk — satu foto
per section, masing-masing menopang satu angka di section yang sama.

## Keputusan yang menyimpang dari rencana awal

1. **CTA bukan WhatsApp.** Aturan Capstone Playbook melarang nomor WhatsApp pengelola masuk repo
   (hanya boleh di `.env`). Tombol utama mengarah ke **chat Shopee**, sekunder ke **lokasi workshop**,
   dan halaman menyebut cara meminta nomor itu. `inject-facts.mjs` tidak pernah menulis nomor ke HTML.
2. **Tidak ada chart batang.** Rencana awal memakai diagram CSS untuk angka terlaris. Checker tidak
   menghitung div CSS sebagai "visual", jadi yang dipakai foto nyata.
3. **Footer memakai `footer.closing`.** Footer sederhana (`.footer`) gagal `container-edges`,
   `one-section`, dan `section-height`.
4. **Semua section `--h: 1`.** `--h: 2` untuk isi 5–9 baris menghasilkan `section-air` dan
   `empty-area` FAIL (bagian hanya terisi 31–36%).

## Tiga dial (wajib, Part 3 rulebook anti-slop)

Diturunkan dari Design Read: **pabrik lokal yang buktinya angka, bukan foto** — tenang, editorial,
dipimpin angka. Nilainya dipegang dari section pertama sampai terakhir.

| Dial | Nilai | Alasan |
|---|---|---|
| **ENERGY** | **2 (Balanced)** | Satu aksen merah bata, satu angka sangat besar di layar pertama, sisanya putih dan udara. Bukan 1 (Linear/GOV.UK, tanpa titik terang) karena hero menyalak lewat angka; bukan 3 (portofolio agency) karena tidak ada warna kedua, ilustrasi, atau gradien. |
| **RHYTHM** | **2 (beberapa jeda)** | Enam bagian, masing-masing tepat satu layar, tepi kiri-kanan sama. Jedanya tiga: dua bagian teks+foto (7/5), satu bagian pernyataan tipografis tanpa foto, dan penutup terbalik. Bukan 1 (grid seragam) karena susunannya berganti; bukan 3 (asimetris) karena tidak ada kolase atau tumpukan. |
| **MOTION** | **1 (hover) + satu moment** | Tombol melangkah saat hover, kartu terangkat 2px, tidak ada yang bergerak sendiri — jenis halaman `service`/`kind other` melarang gerak otomatis (MO-07). Satu pengecualian yang di-*deal* kit: `word-highlight` di `#transparan`, yang bereaksi pada scroll dan berhenti di `prefers-reduced-motion`. |

**Batas yang dijaga:** tidak ada parallax, pin, atau koreografi; tidak ada animasi masuk yang
menyembunyikan kata; satu moment saja (kit membolehkan dua di halaman panjang).

### Kenapa typeface ini (R-06)

Red Hat Display dan Red Hat Text dipilih bukan hanya karena keluar pertama dari deal, tapi karena
bentuknya menjawab isi halaman: **grotesk geometris dengan angka yang tebal dan rata** — halaman ini
dipimpin angka (61.514), jadi hurufnya harus sanggup memikul angka besar pada tracking −3,5% tanpa
jadi lebar dan goyah; `font-variant-numeric: tabular-nums` pada angka hero memakai kekuatan itu.
Namanya tenang dan teknokratis, cocok untuk produsen yang menjual bukti, bukan untuk toko mode yang
butuh serif mewah. Pasangan Display (judul, angka) + Text (isi) menjaga satu keluarga huruf dari
layar pertama sampai footer, sehingga tidak ada dua kepribadian di satu halaman.
