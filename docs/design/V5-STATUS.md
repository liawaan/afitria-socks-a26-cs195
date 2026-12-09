# v5 — apa yang dibangun, dan apa yang diukur

Halaman: `docs/design/previews/e.html` (dibuat dari `docs/design/previews/_src/e.template.html` + `design/data/store-facts.json`).
Arah: **profil & popularitas toko**, bukan galeri foto produk — keputusan pemilik 18 November 2026.

---

## 1. Isi halaman (6 layar, satu bagian per layar)

| # | Bagian | Isi |
|---|---|---|
| 1 | Hero | angka **61.514** (aksen), h1 "Unit terjual dari satu etalase kaos kaki di Babelan", lead + 2 aksi, 4 angka toko (4,9 · 26,9 rb · 47 · 3,6 rb) |
| 2 | `#bukti` | 4 baris angka + satu foto (rentang warna) |
| 3 | `#terlaris` | 5 varian terlaris + satu foto (motif) |
| 4 | `#transparan` | *moment* `word-highlight`: pernyataan yang menguat kata per kata saat di-scroll |
| 5 | `#cara-pesan` | 4 langkah pemesanan + satu foto (kemasan per lusin) |
| 6 | `footer.closing` | CTA besar "Chat lewat Shopee" + kolom tautan + catatan angka |

Semua angka berasal dari `design/data/store-facts.json`, yang dihitung
`design/tools/store_facts.py` dari 47 listing Shopee (panen 8 November 2026).
Tidak ada angka yang diketik tangan di HTML: `inject-facts.mjs` yang menyuntik.

## 2. Angka yang ditampilkan, dan asalnya

| Angka | Nilai | Sumber |
|---|---|---|
| Unit terjual | lebih dari **61.514** | jumlah 45 angka "terjual", "RB+" dibulatkan ke bawah |
| Perkiraan paket | sekitar **5.126** | 61.514 ÷ 12 pasang per paket (23 listing menyebut 12 pasang) |
| Varian terpantau | **47** | `products-index.json` (etalase menampilkan 54) |
| Harga eceran | **Rp 2.500 – 72.000** | `card_text` tiap listing |
| Penilaian · ulasan · pengikut | **4,9 · 26,9 rb · 3,6 rb** | `docs/kanal-digital.md` §2 (audit 8 Nov 2026) |
| Terlaris 1–5 | 10.000 · 7.000 · 7.000 · 5.000 · 5.000 | `card_text` ketiga puluh listing teratas |

Tiga angka **belum terverifikasi** (sejak 2016 · 8 dari 10 pembeli kembali · 34 provinsi)
disuntik dengan penanda `data-unverified` dan `*`, dijelaskan di catatan kaki footer.
Semuanya mati dengan satu saklar: `showUnverified: false` di `design/data/store-facts.json`.

## 3. Hasil pengukuran (semua dijalankan pada versi final)

| Pemeriksa | Perintah | Hasil |
|---|---|---|
| Gate kit | `gate.mjs e.html --profile .taste-skill/chrome-gate` | **GATE: PASS** (0 FAIL, 11 WARN non-blocking) |
| Copy | `copy-lint.mjs e.html --kind service` | **0 FAIL, 0 WARN** |
| Kontrak isi | `node design/tools/check-page.mjs` | **PASS** (13 fakta, 3 penanda) |
| Konsistensi | `consistency.mjs e.html --widths 1440,1024,820,768,390 …` | lihat tabel per lebar di bawah |
| Tata letak | `assets/layout/check.mjs --url e.html …` | **no findings** di 5 ukuran |
| Berat/kecepatan | `perf.mjs e.html` | **0 FAIL, 1 WARN** |
| Ritme | `shoot.mjs --w 1440` dan `--w 390` | **6 bagian, 6 layar, tinggi 1 1 1 1 1 1** di kedua lebar |

Konsistensi per lebar (diukur pada berkas final yang di-commit, `sha256 6155a92215ad8db8`, commit `7c24d3b`):
1440 **0 FAIL** · 1024 **0 FAIL** · 820 1 FAIL · 768 **0 FAIL** · 390 1 FAIL —
**total 2 FAIL / 23 WARN**, dari 120 FAIL / 39 WARN pada percobaan pertama arah ini.

### Dua sisa FAIL, apa adanya

1. **820 px — `empty-area` di hero (58% kosong).** Hero ini sengaja tipografis (tanpa foto) dan kit
   mewajibkan hero setinggi satu layar penuh; di 820×1180 isinya hanya ~590 px. Obatnya menambah
   konten ke hero atau menaruh foto — keduanya bertabrakan dengan arah pemilik.
2. **390 px — footer `closing` kontennya 827 px di area yang boleh 796 px (lebih 31 px).** Footer
   pada ponsel memuat CTA besar + 4 kolom tautan + catatan provenance. Sudah dirapatkan dua kali
   (baris catatan dipendekkan, gap dan tombol dikecilkan); sisa 31 px ini akan hilang kalau satu
   kolom tautan dibuang di ponsel.

Keduanya ritme, bukan cacat visual: pada 1440 dan 390 bagian-bagiannya tepat satu layar
(`shoot.mjs` melaporkan `1 1 1 1 1 1`), dan gate kit sendiri **PASS**.

## 4. Foto

Tiga foto, semuanya milik pemilik dari listing Shopee-nya (panen 8 Nov 2026), 800×800, 54–123 kB,
di `docs/design/previews/assets/img/store/`: `varian.jpg`, `motif.jpg`, `lusin.jpg`.
Dipilih setelah diperiksa dengan mata (yang berisi *size chart* atau banner promo ditolak).
Alasan fotonya ada padahal arahnya "bukan foto produk": kit menuntut setiap bagian punya visual
(`no-visual`), jadi tiap foto adalah **bukti klaim** pada bagian tempat ia berdiri — bukan galeri.

## 5. Yang sengaja tidak dipakai

- **Nomor WhatsApp pengelola:** aturan Capstone Playbook melarang nomor itu masuk repo. CTA utama =
  chat Shopee; halaman menyebut cara meminta nomor.
- **Testimoni & bintang:** tidak ada ulasan asli (`data/raw/reviews/` kosong), jadi tidak ada seksi
  testimoni sama sekali.
- **Chart batang angka terlaris:** checker tidak menghitung elemen div sebagai "visual", jadi
  bagian-bagian itu memakai foto nyata, bukan diagram.
- **`--h: 2` di bagian berbasis baris:** membuat bagian terisi 31–36% dan memicu `section-air` +
  `empty-area`. Semua bagian sekarang `--h: 1`.

## 6. Cara mengulang dari nol

```bash
cd "C:/Users/XMR/Documents/antigravity/afitria-socks-a26-cs195"
python design/tools/store_facts.py            # hitung angka → design/data/store-facts.json
python design/tools/test_store_facts.py       # 6 PASS
node design/tools/inject-facts.mjs            # template → docs/design/previews/e.html
node design/tools/check-page.mjs              # kontrak isi
cd docs/design/previews
export CHROME_PATH="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
SK="C:/Users/XMR/Documents/antigravity/tools/taste-skill/skills/taste-skill"
node "$SK/scripts/copy-lint.mjs" e.html --kind service
node "$SK/scripts/consistency.mjs" e.html --widths 1440,1024,820,768,390 --rhythm-widths 1440,820,768,390 \
  --profile .taste-skill/chrome-check --page service --primary "Chat lewat Shopee"
node "$SK/scripts/gate.mjs" --start e.html --page service --primary "Chat lewat Shopee" --new
node "$SK/scripts/gate.mjs" e.html --profile .taste-skill/chrome-gate
cd ../.. && python design/scripts/build-board-v5.py   # papan FigCraft (app harus jalan --control 7979)
```

Papan tinjauan: `design/mockup-a26-cs195-v5.png` (1440×9010), `.pdf`, `.figcraft`.
Laporan anti-slop: `docs/design/ANTISLOP-REPORT.md`. Aturan mentahnya: `docs/design/vendor/antislop.md`.
Keputusan arah & token: `docs/design/DIRECTION-v5.md`.
