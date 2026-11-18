# Audit anti-slop: `docs/design/previews/e.html`

> **Status tindak lanjut (pemilik halaman, 18 Nov 2026, commit `7c24d3b`).** Ketiga butir
> "WAJIB DIPERBAIKI" di §5 sudah dikerjakan setelah audit ini selesai:
> (1) alasan typeface → `DIRECTION-v5.md` §"Kenapa typeface ini (R-06)";
> (2) dial + Design Read → `DIRECTION-v5.md` §"Tiga dial (wajib, Part 3 rulebook anti-slop)"
> (ENERGY 2 · RHYTHM 2 · MOTION 1, plus tujuan satu moment `word-highlight`);
> (3) skip-link → `<main id="main" tabindex="-1">` + `<a class="skip-link" href="#main">`.
> Verdict di bawah TIDAK diubah: itu hasil ukur auditor pada pin `sha256 842636cf…` (versi 11:29),
> sebelum ketiga perbaikan. Gate kit pada versi sesudahnya: `GATE: PASS`.
> Catatan kit di §6 (urutan Tab saat sheet terbuka) berasal dari `assets/system.js` milik kit; berkas
> kit tidak disunting — dilaporkan apa adanya.


## Audit ulang — versi final (18 November 2026)

**Halaman yang diaudit (pin baru):** `docs/design/previews/e.html` — **217 baris, 13.729 byte, sha256 `842636cf8a63cd94f665755e54cba3c590a118d4399690866cc1c242a1de39e9`, mtime 18 November 2026 11:29:11**. Berkas ini hasil generate `design/tools/inject-facts.mjs` dari `docs/design/previews/_src/e.template.html` (217 baris, 13.778 byte, sha256 `825c0ce4…`, mtime 11:29:11), angka dari `design/data/store-facts.json`. Rulebook: `docs/design/vendor/antislop.md` (60.847 byte, 745 baris). Mode: **`during`**.

**Cara verifikasi.** Halaman disajikan lewat HTTP `http://127.0.0.1:8899/e.html` (modul ES tidak jalan di `file://`); isi yang disajikan identik byte-per-byte dengan berkas di disk (sha256 sama, `diff` bersih). Diukur dengan Edge headless lewat `playwright-core`: 1440×900, 1024×900, 1023×900, 768×1024, 390×844, 360×640, 320×568, plus 390×844 dengan `prefers-reduced-motion: reduce` dan 390×844 tanpa JavaScript. Yang diukur: overflow per elemen, `display` dan kotak navbar, buka/tutup sheet lewat klik/Tab/Shift+Tab/Escape, urutan Tab, outline fokus, warna dan ukuran teks hasil render, status foto, accessibility tree lewat CDP, dan waktu opacity hero.

**Catatan versi.** Laporan pertama dipatok ke `e.html` versi 179 baris (10:11). Saat audit ulang ini berjalan berkas berubah tiga kali: versi antara 217 baris/13.963 B, lalu 216 baris/13.791 B pukul 11:16:27 (baris "Buka dan lokasi" dihapus dari daftar `#bukti`), lalu versi final 217 baris/13.729 B pukul 11:29:11 (CSS footer ponsel dirapatkan, teks legal dipendekkan). **Semua angka di bagian "Audit ulang" ini diukur ulang pada versi final tersebut**, bukan diwarisi dari laporan lama.

### 1. Klaim perbaikan pemilik: hasil verifikasi

| # | Klaim | Status | Bukti baru (versi final) |
|---|---|---|---|
| 1 | R-02: em dash sudah hilang | **PASS** | 0 karakter U+2014 di `e.html` dan `_src` (`grep -c '—'` = 0), dan 0 di `document.body.innerText` pada 1440/1024/1023/768/390/320 px. Kalimat lama kini berbunyi (baris 210): "…“4RB+” dibulatkan ke bawah, jadi jumlah aslinya lebih tinggi." Sisa 5 en dash (U+2013) di "Senin–Sabtu", "08.00–16.00", "hitam–putih" — R-02 hanya melarang em dash. `copy-lint.mjs --kind service` → 0 FAIL, 0 WARN (334 kata). |
| 2 | R-03/C-4: tombol menu + `assets/system.js` di ≤1023 px | **PASS** | `<button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">` (baris 103) + `<script type="module" src="assets/system.js">` (baris 215). Terukur: toggle 44×44 px di 1023/768/390/360/320; diklik → `.nav.is-open`, `aria-expanded="true"`, `.nav__links` `display:flex`, baris tautan 342×56 px (390) / 272×56 (320) / 927×56 (1023), CTA sheet 48 px (y=780 di 390; y=504 di 320), `body.nav-locked`; klik "Varian"/"Angka" → hash benar, sheet tertutup, target `top 0`; Escape → tertutup, fokus kembali ke `nav__toggle`; di 1024 px tautan `flex` dan toggle `display:none` (breakpoint tepat di 1023/1024). 0 overflow: `scrollWidth == innerWidth` di ketujuh lebar, pemindaian seluruh elemen (390/320/768) 0 pelanggar, kotak section bersambung tanpa celah/tumpang tindih. 0 error konsol dan 0 permintaan gagal di semua konteks ber-JS. |
| 3 | C-5: h1 diganti, alt foto pertama tanpa angka | **PASS** | h1 (baris 110): "61.514 Unit terjual dari satu etalase kaos kaki di Babelan." — tidak lagi mengklaim khusus "kaos kaki jempol". Alt foto pertama (baris 141): "Gulungan kaos kaki berbagai warna dari etalase Afitria, masing-masing berlabel nama warna" — tanpa angka; foto diperiksa ulang secara visual: 14 gulungan berlabel nama warna, tanpa angka atau banner. Semua angka yang tampil tetap berasal dari `store-facts.json`; `check-page.mjs` → PASS (13 fakta terverifikasi, 3 penanda `*`). |
| 4 | Section `#transparan` + moment, favicon, breakpoint ≤639/≤1023 | **PASS** | Section ada di baris 164 (`data-moment="word-highlight"`, `aria-label="Catatan angka"`); moment termuat: 21 `.mo-w`, `data-ready="1"`, teks 48 px di desktop dan 30 px di 390; kata menyala saat digulir (semua `is-on` saat di tengah layar, kata `<strong>` menjadi aksen); `prefers-reduced-motion` → seluruh teks tinta penuh + strong aksen, transisi ~0; tanpa JS → teks tinta biasa (tidak ada teks tersembunyi). Favicon `assets/img/store/favicon.svg` (HTTP 200, huruf "A" putih di kotak aksen). Breakpoint ≤1023/≤639 aktif: gambar 16/9 → 4/3 dengan `max-height`, kolom footer 2×, sheet nav. |

### 2. Ringkasan versi final

| | |
|---|---|
| Verdict | **FAIL** |
| Hard Gate (R-02…R-40) | **PASS** — 0 FAIL; R-02 dan R-03 tertutup (WARN: R-17, R-23, R-36) |
| Craftsmanship | C-1 PASS (2 gesekan), **C-2 WARN**, C-3 PASS, C-4 PASS, C-5 PASS |
| Liveliness | **FAIL** — dial ENERGY/RHYTHM/MOTION dan Design Read masih tidak dideklarasikan di dokumen mana pun; focal point kini PASS (angka 68 px > h1 60 px di 1440; 40 px > 30 px di ponsel) |
| WARN tersisa | C-2, R-05, R-06, R-17, R-19, R-21, R-23, R-36, Part 1 Layout, identitas motif; plus catatan baru (urutan Tab sheet, tautan footer 20 px di 768, hero tak terlihat ~1 dtk, tautan Facebook) |
| Delivery Gate | **FAIL** — Block 1 PASS; Block 2 FAIL (R-06); Block 3 FAIL (dials + Design Read); Block 4 FAIL (C-2) |

### 3. Tabel per aturan (versi final)

#### Craftsmanship Standard

| Aturan | Hasil | Bukti |
|---|---|---|
| C-1 Intentionality | PASS | Alasan keputusan tertulis di `DIRECTION-v5.md` (61 baris, tidak berubah): palet/tipe dari deal kit, tiga foto beserta alasannya, CTA bukan WhatsApp, footer `closing`, semua section `--h: 1`. Dua gesekan: kalimat arah baris 14–15 masih "bukan foto" (rekonsiliasi di bagian "Foto"), dan section `#transparan` + moment `word-highlight` belum punya baris alasan di dokumen arah. |
| C-2 Functional Completeness | WARN | Semua kontrol berfungsi (6 anchor internal unik diklik → target ada, `top 0`; tombol menu buka/tutup/Escape; 6 tautan luar nyata), **kecuali skip-link**: `<a class="skip-link" href="#top">Lewati ke isi</a>` (baris 93) menuju `<body id="top">`, bukan `<main>` (baris 107, tanpa id). Terukur: setelah Enter pada skip-link → hash `#top`, `scrollY 0`, `document.activeElement = BODY`; tidak ada yang dilewati. Checker kit juga memberi WARN `skip-link`. **Tindakan:** `<main id="main" tabindex="-1">` + `href="#main"`. |
| C-3 Content-Driven Composition | PASS | Lima section di `main` (hero, `#bukti`, `#terlaris`, `#transparan`, `#cara-pesan`) + footer `closing`; tidak ada FAQ/testimoni/logo bar/galeri. `#transparan` menopang klaim "angka bisa diperiksa", bukan section template. |
| C-4 Resilience | PASS | Breakpoint 320–1440 tanpa overflow; `prefers-reduced-motion` mematikan entrance (hero op 1 pada 80 ms) dan moment tetap terbaca; tanpa JS halaman tetap terbaca (2.112 karakter teks), toggle tidak dirender (tidak ada kontrol mati), tautan section pindah ke kolom footer. Catatan WARN baru: Tab maju saat sheet terbuka (lihat §6). |
| C-5 Evidence Over Claims | PASS | Dua klaim lama sudah diperbaiki (h1 tidak lagi "kaos kaki jempol"; alt tanpa angka dan cocok dengan foto). Semua angka tampil punya entri ber-`source` di `store-facts.json`; tiga placeholder `verified:false` ditandai `*` (tiga `<sup>`, bukan link, `tabIndex` -1) dan dijelaskan di `#catatan-angka`. Sisa presisi angka dicatat di R-17. |

#### Group 1: Hard Gate

| Aturan | Hasil | Bukti |
|---|---|---|
| R-02 Copywriting | PASS | 0 em dash (berkas dan teks render di 7 lebar). Lihat §1 butir 1. |
| R-03 Mobile Responsiveness | PASS | 0 overflow (`scrollWidth == innerWidth` di 1440/1024/1023/768/390/360/320; 0 elemen melewati tepi di 390/320/768), teks tidak keluar kontainer, section tidak bertabrakan, navbar nyaman dipakai (toggle 44×44, sheet 56 px/baris, Escape, scroll lock), tombol 44–48 px (`--btn-h: 44px`; CTA penutup 83 px di desktop, 48 px di ≤639). Catatan: tautan teks footer 20 px di 768 (44 px di ≤639) — teks, bukan tombol. |
| R-17 Data & Numbers | WARN | Semua angka punya sumber. Tiga sisa presisi: (a) baris 113 "batas bawah dari 47 listing", sedangkan JSON mencatat "45 dari 47 listing punya angka terjual" — angka 45 tidak disebut; (b) baris 137 label sudah naik jadi "Harga eceran", tetapi "termasuk aksesoris" (catatan `price_min`) masih hilang; (c) meta description baris 7 menyebut "47 varian kaos kaki jempol nilon" padahal 47 listing termasuk satu kemasan/aksesori. **Tindakan:** tambahkan "45 dari 47" dan "termasuk aksesoris"; longgarkan meta. |
| R-18 Testimonials | TIDAK BERLAKU | 0 bagian testimoni; bukti sosial "4,9 dari 5" dan "26,9 rb" berasal dari halaman toko. |
| R-23 Clarification & Visual Assets | WARN | Tiga foto milik pemilik dari listing Shopee (alasannya di `DIRECTION-v5.md`); angka dikonfirmasi. Yang belum tercatat: glyph mark `data-mark="stack"` (baris 94, 201) dan favicon baru (huruf "A" pada kotak aksen) — keputusan pemilik/izin tidak terekam. Nama sebagai teks (carve-out) terpenuhi. **Tindakan:** catat dua aset itu di `DIRECTION-v5.md`. |
| R-24 Navigation | PASS | Enam tujuan anchor unik (`#top`, `#bukti`, `#terlaris`, `#cara-pesan`, `#contact`, `#catatan-angka`) semuanya ada dan diklik satu per satu (hash benar; target `top 0`, kecuali `#catatan-angka` di dasar halaman). Tiga item nav + kolom footer menunjuk section nyata; `#transparan` tidak ditautkan dari mana pun (boleh, bukan link hantu). |
| R-25 Color Contrast | PASS | Terukur dari warna render: ink `#0a0a0a` 19,8:1; muted `#4a4a4a` 8,86:1; aksen `#d92b21` 4,86:1; putih di atas aksen 4,86:1. Teks moment saat istirahat `rgb(120,120,120)` = 4,42:1 pada 48 px (ambang teks besar 3:1). Tidak ada teks di atas gradient. |
| R-26 Interactive Elements | PASS | 13 anchor internal + 6 tautan luar (3 URL) berperilaku; tidak ada tombol mati/form. Tautan luar: Shopee 200; Maps 200 (judul "PRODUSEN KAOSKAKI AFITRIA BEKASI"); Facebook membalas 400 pada redirect login (proteksi bot) — URL nyata tetapi tidak bisa dikonfirmasi 200 dari sini. |
| R-32 Keyboard Accessibility | PASS | Urutan Tab saat sheet tertutup di 390: skip-link → logo → "Chat lewat Shopee" → tombol "Menu" → "Lihat buktinya" → "Buka etalase"; setiap perhentian outline `2px rgb(217, 43, 33)`; Enter/Space pada toggle, Escape menutup dan mengembalikan fokus. Catatan baru: saat sheet terbuka, Tab maju dari toggle mendarat di "Lihat buktinya" (y=471) yang tertutup sheet (`elementFromPoint` = sheet); Shift+Tab mencapai CTA sheet (y=780) lalu tiga tautan — lihat §6. |
| R-33 No File/CSS Patching | PASS | Tidak ada skrip penambal CSS. `inject-facts.mjs` adalah build data (`{{fact:key}}` → nilai JSON) dan menolak placeholder tersisa. Konsekuensi tetap: `e.html` hasil generate — perbaikan di `_src/e.template.html` lalu regenerate. |
| R-35 Verify Before You Deliver | PASS (catatan) | Audit ini menjalankan halaman lewat HTTP dan mencatat click-through: tombol menu (buka/tutup/Escape/klik tautan), 6 anchor internal diklik, 3 URL luar diperiksa, 7 lebar viewport, reduced-motion, tanpa JS; 0 error konsol, 0 permintaan gagal. `docs/TEST-LOG.md` bagian 4 belum diperbarui untuk `e.html` — disarankan menyalin ringkasan ini. |
| R-36 No Fabricated Claims | WARN | Tidak ada klaim keamanan/kepatuhan/performa. Satu klaim dagang tanpa sumber tetap ada: "harga partai berbeda dari harga eceran" (baris 178), tidak ada di `store-facts.json`. **Tindakan:** konfirmasi ke pemilik lalu catat, atau hapus. |
| R-37 Design Direction Required | PASS | `DIRECTION-v5.md` ada (61 baris): keputusan pemilik, satu kalimat arah, referensi Behance + yang dibuang, aturan angka, token, alasan foto, empat penyimpangan. Gesekan C-1 di atas bersifat lunak. |
| R-38 Real Content or Honest Placeholder | PASS | Tidak ada testimoni/nama/angka karangan; tiga placeholder ditandai `*` + penjelasan; tidak ada tautan hantu. |
| R-39 Accessible Semantics & Interaction | PASS | Temuan lama tertutup: 0 kontrol bernama "*" (`starControls` = 0; tiga penanda `*` kini `<sup>` non-fokus). Semua anchor native dengan `cursor:pointer`, gambar punya alt, `lang="id"`, `<title>` unik, landmark lengkap, zoom tidak diblokir, heading h1→h2→h3 tanpa tingkat terlewat, hover/active ada, `prefers-reduced-motion` dihormati (moment + entrance). |
| R-40 Performance Mechanisms | PASS | Tiga `<img>` `width="800" height="800"` = natural 800×800, `loading="lazy"`, ruang terkunci (`aspect-ratio` + `max-height`); tidak ada script pihak ketiga di `<head>`; Google Fonts didahului `preconnect`; tidak ada angka performa yang diklaim tanpa ukur. |
| R-27 / R-28 / R-34 | TIDAK BERLAKU | R-27: halaman statis pra-render (0 fetch data; satu modul kit + moment), tidak ada state kosong/muat/galat data. R-28: 0 FAQ. R-34: satu tema terang, tanpa toggle. |

#### Group 2: Purpose-Gate dan Group 3: Quality Locks

| Aturan | Hasil | Bukti |
|---|---|---|
| R-01 Color & Gradients | PASS | 0 gradient/orb/glow; warna solid dari token (baris 28–31); alasan palet `white-signal-red` tertulis. |
| R-04 Icons | PASS | 0 ikon set; satu `<svg>` panah 12 px di CTA penutup (baris 196, `aria-hidden`); ikon menu inline 18 px (baris 103). |
| R-06 Typography | WARN | Tidak ada monospace besar / uppercase bertracking lebar. Typeface Red Hat Display/Text masih dipilih prosedural: "Deal: … tipe `red-hat` … Diambil **yang pertama**" (`DIRECTION-v5.md` baris 26–27) — tidak ada alasan karakter merek. **Tindakan:** satu baris alasan di `DIRECTION-v5.md`. |
| R-07 / R-08 / R-09 | PASS | 0 grid/blueprint/dot pattern; satu panah di CTA penutup; 0 badge/pill. |
| R-10 / R-12 / R-13 | PASS | 0 `backdrop-filter`; 0 `box-shadow` pada elemen yang dipakai; 0 glow. |
| R-14 / R-22 | TIDAK BERLAKU (R-14) · PASS (R-22) | Tidak ada kartu; tidak ada ilustrasi stok — tiga foto produk asli. |
| R-19 Animations | WARN | Entrance hero + hover/press + moment word-highlight. Tujuan UX hanya di komentar CSS kit; MOTION tidak dideklarasikan. Terukur: `#hero-h` opacity 0 pada 100 ms dan 500 ms, 0,17 pada 900 ms, 1 pada 1300 ms — klaim utama tidak terlihat sekitar 0,9–1,0 detik tiap muat (reduced-motion: op 1 pada 80 ms). Tidak ada fade+float+scale serentak. **Tindakan:** tulis tujuan gerak; pertimbangkan memuat `assets/motion/motion.js` atau melepas `data-enter`/baris 87. |
| R-05 Layout & Page Structure | WARN | Tidak ada pola template terlarang; footer punya blok CTA penutup. Tiga section isi masih memakai kerangka sama (teks `span-7` + foto `span-5`), semua section `--h: 1`; section `#transparan` menambah satu komposisi berbeda (statement), tetapi RHYTHM belum dideklarasikan sehingga keseragaman tidak bisa diverifikasi sebagai pilihan. **Tindakan:** tulis "RHYTHM 1" di `DIRECTION-v5.md`. |
| R-11 Border Radius | PASS | Satu skala `data-radius="soft"`; tombol 8 px; foto `--r-lg`; 0 pill. |
| R-15 / R-16 | PASS | CTA spesifik ("Lihat buktinya", "Buka etalase", "Chat lewat Shopee"); 0 buzzword. |
| R-20 / R-30 | PASS | Identitas spesifik (angka sebagai judul, baris bukti bertanggal, provenance, foto penopang klaim); tidak meniru produk populer. |
| R-21 Dark Mode | WARN | Hanya tema terang; alasan "tema terang adalah keputusan" belum ditulis; token `--p-inv-*` disiapkan tetapi tidak dipakai. |
| R-29 Color Palette | PASS | Netral + satu aksen `#d92b21`; tidak ada 5+ warna. |
| R-31 Every Decision Must Have a Reason | PASS | Alasan satu baris tersedia untuk palet, foto, CTA, footer, `--h: 1`; yang belum: nilai dial (Liveliness) dan alasan typeface (R-06). |

#### Part 3: Liveliness Toolkit

| Butir | Hasil | Bukti |
|---|---|---|
| Dial ENERGY/RHYTHM/MOTION + Design Read | **FAIL** | Tidak ada baris dial/Design Read di `DIRECTION-v5.md` (61 baris, dibaca seluruhnya) maupun dokumen lain: grep `ENERGY`, `RHYTHM`, `MOTION`, `Design Read`, `Reading this as` di `docs/`, `design/`, `.taste-skill/` = 0 hasil (kecuali laporan ini). `.taste-skill/direction.json` hanya merekam `tone: bold` + arah `sentence-as-layout`, bukan dial. **Tindakan:** tulis satu baris, mis. "Reading this as: halaman profil toko untuk pembeli partai, gaya etalase putih, dial ENERGY 2 / RHYTHM 1 / MOTION 1". |
| Konsistensi dengan dial | TIDAK BERLAKU | Tidak ada dial yang diklaim. |
| Satu focal point per layar | PASS (naik dari WARN) | Angka kini elemen terbesar di layar pertama: `61.514` 68 px aksen vs h1 60 px ink di 1440; 49,15 px vs 43,0 px di 1024; 40 px vs 30 px di 390/320; angka juga baris pertama (`.hero__num` `display:block`). |
| Whitespace sebagai struktur | PASS | `--h: 1` + `min-height` per section; jarak dari token `--s-*`; setiap section tepat satu layar di 1440/1024/768/390 (900/900/1024/844 px), dan di 320 section tumbuh secukupnya tanpa tumpang tindih. |
| Satu aksen yang disengaja | PASS | Satu aksen `#d92b21` untuk angka, tombol primer, penanda `*`, cincin fokus, dan kata `<strong>` moment. |
| Identity motif | WARN | Gestur berulang masih pola kit (baris nama + `<small>` + nilai; teks-kiri/foto-kanan); penanda `*` kini hanya di footer legal; section `#transparan` memakai moment kit yang generik. **Tindakan:** ulangi satu gestur milik produk ini atau sebut pola teks-foto sebagai motif di `DIRECTION-v5.md`. |

#### Part 1: pemindaian pola slop

| Area | Hasil | Bukti |
|---|---|---|
| Visual & Color | PASS | 0 gradient/glass/glow/shadow; radius 8 px; palet putih–ink–muted + satu aksen; tiga foto produk asli (bukan skeleton/ilustrasi). |
| Layout & Components | WARN | Tidak ada bento/"3 langkah"/3 kolom harga/"Trusted by"/terminal palsu; yang tersisa: tiga section isi berkerangka sama + ritme seragam (lihat R-05). |
| Copywriting & Content | PASS (naik dari FAIL) | 0 em dash; 0 buzzword; CTA spesifik; tidak ada testimoni/statistik karangan. |
| Decorative Elements | PASS | 0 ikon set/badge/pill/garis aksen; satu glyph mark + panah CTA. |
| Identity & Originality | PASS | Tidak bisa ditukar dengan toko lain tanpa kehilangan isi (angka sebagai judul, bukti bertanggal, provenance, foto penopang klaim). |
| Accessibility | PASS | Kontras terukur (19,8 / 8,86 / 4,86; moment 4,42 pada teks 48 px), fokus 2 px aksen di setiap perhentian Tab, ketiga gambar punya alt, moment menghormati reduced motion. |

### 4. Delivery Gate (versi final)

Kutipan ketentuan tetap sama (rulebook baris 664–671, 745): satu jawaban `ya` (atau `tidak` di Block 3) berarti jangan dikirim.

| Blok | Hasil | Bukti ringkas |
|---|---|---|
| Block 1: Hard Gate | **PASS** | Semua jawaban "tidak": 0 em dash; 0 overflow dan navbar utuh di semua breakpoint; angka punya sumber; tidak ada testimoni karangan; aset visual dari pemilik/placeholder jujur (catatan R-23); anchor nav nyata (6/6 resolve); kontras AA; tidak ada kontrol mati (click-through); R-27 N/A (statis); 0 FAQ; keyboard + fokus jalan; tanpa tambalan CSS; satu tema; halaman dijalankan + click-through tercatat (laporan ini); tidak ada klaim keamanan/performa karangan; arah tertulis; tidak ada konten karangan; semantik/alt/lang/landmark lengkap; media punya dimensi. |
| Block 2: Purpose-Gate | **FAIL** | Satu jawaban "ya": typeface dipilih lewat deal kit tanpa alasan karakter merek (R-06). Ditambah R-19: tujuan gerak tidak tertulis di dokumen halaman. Teknik lain bersih (tanpa gradient, glass, glow, shadow, ikon set, badge, ilustrasi, kartu). |
| Block 3: Liveliness | **FAIL** | Dua jawaban "tidak": dial tidak dideklarasikan, dan Design Read tidak pernah ditulis. Focal point, whitespace, dan aksen kini "ya"; identity motif masih WARN. |
| Block 4: Craftsmanship & Quality Locks | **FAIL** | Satu jawaban "ya": C-2 (skip-link `#top` tidak melewati nav). C-1, C-3, C-4 (kini lolos), C-5 (kini lolos), R-05/R-21 (WARN), R-11, R-15, R-16, R-20, R-29, R-30, R-31 dinilai "tidak". |
| **Delivery Gate keseluruhan** | **FAIL** | Satu FAIL berarti halaman belum boleh dikirim menurut rulebook. Gate kit (`gate.mjs`) PASS (0 FAIL, 10 WARN non-blocking) tidak menggantikan gate empat blok ini: gate kit tidak memeriksa dial, alasan typeface, atau fungsi skip-link. |

### 5. WAJIB DIPERBAIKI

Tiga hal ini yang menahan Delivery Gate. Tidak ada lagi pelanggaran Hard Gate di halaman.

1. **Block 2 / R-06 — alasan typeface.** Tambahkan satu baris di `docs/design/DIRECTION-v5.md` yang menerangkan kenapa Red Hat Display/Text cocok untuk nada etalase ini; sekarang satu-satunya alasan adalah "diambil yang pertama" dari deal `start.mjs`.
2. **Block 3 — dial + Design Read.** Tulis satu baris di `DIRECTION-v5.md`, mis. "Reading this as: halaman profil toko untuk pembeli partai per lusin, gaya etalase putih satu aksen, dial ENERGY 2 / RHYTHM 1 / MOTION 1", dan sebut tujuan gerak (entrance hero + moment `word-highlight`) agar R-19 tertutup.
3. **Block 4 / C-2 — skip-link.** Ubah `_src/e.template.html`: beri `<main id="main" tabindex="-1">` dan arahkan `<a class="skip-link" href="#main">Lewati ke isi</a>`, lalu regenerate dengan `node design/tools/inject-facts.mjs`. Bukti sekarang: Enter pada skip-link → `#top`, `scrollY 0`, fokus `BODY` (tidak melewati nav).

**Disarankan (bukan penghalang gate):** R-19 jeda hero ~1 detik (muat `assets/motion/motion.js` atau lepas `data-enter`/baris 87); R-17 tambahkan "45 dari 47" dan "termasuk aksesoris"; R-36 sumber untuk "harga partai berbeda dari harga eceran"; R-23 catat mark + favicon; salin click-through ke `docs/TEST-LOG.md` bagian 4; perbaiki urutan fokus sheet di kit (lihat §6).

### 6. Temuan baru dan catatan versi final

- **Urutan Tab saat sheet nav terbuka (baru, level kit).** Di 390: buka menu lewat Enter pada toggle (fokus tetap di toggle), lalu Tab → fokus pindah ke "Lihat buktinya" (y=471) yang **tertutup** sheet (sheet menutupi y=56–844; `elementFromPoint` di tengah tombol = elemen sheet), jadi indikator fokus tidak terlihat. Shift+Tab dari toggle justru mencapai CTA sheet (y=780) lalu "Cara pesan" (y=186), "Varian" (y=129), "Angka" (y=72) — semua terlihat dan bisa di-Enter. Penyebabnya `assets/system.js` kit (tidak diubah, lolos `kit-edited`): `setOpen()` tidak memindahkan fokus ke tautan pertama dan tidak membuat `main` inert. Perbaikan di kit (bukan di `e.html`).
- **Hero tidak terlihat ~1 detik tiap muat.** `#hero-h` opacity 0 pada 100/500 ms, 0,17 pada 900 ms, 1 pada 1300 ms (1440×900, motion normal); `prefers-reduced-motion` op 1 sejak 80 ms. Angka baru untuk R-19 (laporan lama mencatat ~0,8 dtk).
- **Tautan teks footer 20 px di 768.** Semua tombol ≥44 px dan tautan footer 44 px di ≤639, tetapi di 768 tautan kolom footer hanya 20 px tinggi (teks, bukan tombol; di luar huruf R-03, relevan untuk layar sentuh tablet).
- **Facebook 400.** `curl` ke `https://www.facebook.com/afitriasock/` diarahkan ke halaman login dan menjawab HTTP 400 (proteksi bot); Shopee 200, Maps 200. Tautan bukan hantu, tetapi status 200-nya tidak bisa dikonfirmasi dari sini (laporan lama mencatat 200 untuk ketiganya).
- **Status gate kit.** Build ditutup pemilik pukul 11:13 (`build.done.json`), jadi `gate.mjs` manual sekarang menjawab `GATE: OFF`. Bukti gate: `docs/design/previews/e-gate.txt` (11:04) `GATE: PASS` 0 FAIL/10 WARN; saya menjalankan ulang komponennya pada versi terpatok (setelah edit 11:29): `consistency.mjs --quick --widths 1440,390` → **0 FAIL** (10 WARN bernama: scroll-reveal, copy-headline 11 kata, copy-buttons "Lihat buktinya" tanpa kata kerja, section-gaps 302 px vs median 202 px, links "Chat lewat Shopee" → `#contact`, nav-labels, nav-current, skip-link, photo-set `lusin.jpg`, orphan "61.514"); `assets/layout/check.mjs --sizes 1440x900,390x844` → `findings: []`, `overflowX: false`; `copy-lint` → 0 FAIL/0 WARN (334 kata); `check-page` → PASS. Semua dijalankan ulang setelah edit terakhir 11:29.
- **Dua blok bernama "Catatan angka".** Section `#transparan` (`aria-label="Catatan angka"`) dan `div#catatan-angka` di footer legal; tautan footer "Catatan angka" menuju yang di footer, section `#transparan` tidak ditautkan. Tidak melanggar R-24, tetapi penamaan ganda bisa membingungkan pembaca layar.
- **Dari laporan pertama, tidak diukur ulang:** batas tombol sekunder ≈1,6:1 terhadap putih (WCAG 1.4.11, di luar R-25); `og:image` jalur relatif; ketidakcocokan catatan asal foto `assets/img/store/index.json` vs `docs/design/SHOPEE-PHOTOS.md`. Batas audit juga tetap: tanpa Lighthouse/data lapangan, tanpa perangkat fisik, tanpa pembaca layar nyata (semantik lewat accessibility tree Chrome).

### 7. Riwayat: laporan pertama (versi 10:11) dan status tiap temuan lama

| Temuan lama | Status sekarang | Bukti baru |
|---|---|---|
| R-02 em dash (baris 173) | **PASS — selesai** | 0 em dash; kalimat diganti koma (baris 210). |
| R-03 navbar tanpa tautan ≤1023 | **PASS — selesai** | Toggle 44×44 + `system.js`; sheet 56 px; Escape; 0 overflow. |
| C-2 skip-link menuju `#top` | **WARN — masih** | Masih `href="#top"`, `main` tanpa id; fokus berakhir di `BODY`. |
| C-4 Resilience FAIL | **PASS — selesai** | Nav berfungsi di semua breakpoint, reduced-motion & no-JS aman; catatan Tab sheet (baru). |
| C-5 h1 "kaos kaki jempol" + alt "sepuluh warna" | **PASS — selesai** | h1 baru (baris 110); alt baru tanpa angka (baris 141). |
| R-05 ritme seragam, RHYTHM tak dideklarasikan | WARN — masih | Tiga kerangka teks+foto; RHYTHM tetap tidak ditulis. |
| R-06 typeface tanpa alasan karakter | WARN — masih | `DIRECTION-v5.md` baris 26–27 tidak berubah. |
| R-17 tiga ketidakcocokan angka | WARN — sebagian | Label "Harga eceran" masuk; "45 dari 47" dan "termasuk aksesoris" belum. |
| R-19 gerak tanpa tujuan tertulis | WARN — masih | Masih hanya komentar kit; hero 0,9–1,0 dtk tak terlihat. |
| R-21 alasan tema terang | WARN — masih | Tidak ada baris alasan; token inv tidak dipakai. |
| R-23 mark logo tanpa catatan | WARN — masih | Belum dicatat; tambah favicon baru. |
| R-35 tanpa click-through tercatat | **PASS — catatan** | Click-through ada di laporan ini; `TEST-LOG.md` belum diperbarui. |
| R-36 "harga partai" tanpa sumber | WARN — masih | Baris 178 tidak berubah. |
| R-39 kontrol bernama "*" | **PASS — selesai** | 0 kontrol bernama "*"; penanda `*` kini `<sup>` non-fokus. |
| Liveliness: dial + Design Read | **FAIL — masih** | 0 baris dial/Design Read di seluruh dokumen. |
| Liveliness: focal point (angka kalah dari h1) | **PASS — selesai** | 68 px vs 60 px (1440); 40 px vs 30 px (390). |
| Liveliness: identity motif | WARN — masih | Pola kit; `*` hanya di footer. |
| Part 1 Copywriting FAIL / Layout WARN | **PASS / WARN** | Em dash hilang; kerangka section tetap seragam. |
| Delivery Gate Block 1 / 2 / 3 / 4 | **PASS / FAIL / FAIL / FAIL** | Block 1 kini bersih; Block 2 (R-06), Block 3 (dial), Block 4 (C-2) terbuka. |
| Verdict laporan pertama: FAIL | **FAIL — masih** | Hard Gate bersih; gate empat blok belum. |
| WAJIB DIPERBAIKI lama: R-02, R-03 | **Selesai keduanya** | Lihat §1. |



---

## Arsip — laporan pertama (18 November 2026, versi 10:11)

> Isi di bawah ini dipertahankan apa adanya dari laporan pertama. Sebagian temuannya sudah diperbaiki; status terbaru tiap temuan ada di tabel riwayat pada bagian "Audit ulang" di atas.

Halaman yang diaudit: profil/popularitas toko Afitria Socks. Laporan ini dipatok ke `e.html` versi 18 November 2026 10:11 (179 baris, 11.907 byte, sha256 `a09e2ebf…`), hasil generate `design/tools/inject-facts.mjs` dari `docs/design/previews/_src/e.template.html` (179 baris) dengan angka dari `design/data/store-facts.json`. Berkas itu sempat berubah saat audit berjalan (versi 09:51 masih 167 baris, tanpa foto), jadi nomor baris di sini hanya sah untuk versi yang dipatok. Rulebook: `docs/design/vendor/antislop.md`, 60.847 byte, 745 baris (R-01 sampai R-40, C-1 sampai C-5, Liveliness Toolkit, Delivery Gate empat blok). Mode yang dipakai: **`during`**.

Verifikasi dilakukan di browser, bukan hanya dengan membaca kode: Chrome headless pada 1440x900, 390x844, dan 320x568, plus 390x844 dengan `prefers-reduced-motion: reduce`; pengukuran overflow, `display` navbar, urutan Tab, outline fokus, warna dan ukuran teks hasil render, status muat foto, dan accessibility tree lewat CDP. Hasil otomatis yang tidak diulang sebagai temuan: `node design/tools/check-page.mjs` → `PASS check-page: 13 fakta terverifikasi, 3 penanda unverified`; `docs/design/e-copylint.txt` → `0 FAIL, 0 WARN`; render 0 error konsol, 0 permintaan gagal, ketiga foto termuat 800x800.

### Ringkasan

| | |
|---|---|
| Verdict | **FAIL** |
| Hard Gate | 2 FAIL: **R-02** (satu em dash di baris 173) dan **R-03** (navbar tanpa tautan bagian di ≤1023px, tanpa pemicu) |
| Craftsmanship | 1 FAIL (**C-4**, akar masalahnya sama dengan R-03), 2 WARN (C-2, C-5) |
| WARN lain | R-05, R-06, R-17, R-19, R-21, R-23, R-35, R-36, R-39, Part 1 Layout, serta 2 butir Liveliness |
| Dinilai | 45 aturan (R-01..R-40 dan C-1..C-5), 6 area Part 1, 6 butir Liveliness, 4 blok Delivery Gate |
| Delivery Gate | **FAIL** (ketiga blok pertama punya minimal satu jawaban yang salah) |

### Tabel per aturan

### Craftsmanship Standard

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| C-1 Intentionality | PASS | Keputusan visual dan copy punya alasan tertulis di `DIRECTION-v5.md` (61 baris): palet dan tipe dari deal kit (`white-signal-red`, `red-hat`), tiga foto beserta alasan tiap foto (bagian "Foto"), CTA bukan WhatsApp (butir 1), footer `closing` (butir 3), semua section `--h: 1` (butir 4). Sisa gesekan: kalimat arah di baris 14-15 masih berbunyi "bukan foto", sedangkan halaman memakai tiga foto; rekonsiliasinya ada di bagian "Foto", bukan di kalimat arah. |
| C-2 Functional Completeness | WARN | 18 anchor: 12 menuju 6 tujuan dalam halaman yang semuanya resolve, 6 menuju 3 URL luar yang menjawab HTTP 200 (Maps me-resolve ke "PRODUSEN KAOSKAKI AFITRIA BEKASI"). Satu kontrol tidak melakukan yang dikatakannya: `<a class="skip-link" href="#top">Lewati ke isi</a>` (baris 61) menuju `<body id="top">` (baris 58), yaitu puncak halaman di bawah nav tetap, bukan `<main>` (baris 74). **Tindakan:** beri `<main id="main">` dan ubah baris 61 menjadi `href="#main"`. |
| C-3 Content-Driven Composition | PASS | Empat section di `main` (75, 96, 116, 134) plus blok penutup di footer (152) menjawab satu bagian cerita yang disetujui pemilik: angka, bukti, terlaris, cara pesan, ajakan. Tidak ada section template: 0 FAQ, 0 testimoni, 0 logo bar, 0 galeri. Tiga foto bukan galeri, masing-masing menopang satu klaim di section yang sama (alasan tertulis di `DIRECTION-v5.md` bagian "Foto"). |
| C-4 Resilience | FAIL | Di 390 dan 320 px, `.nav__links` terukur `display: none`, `.nav__toggle` tidak ada, dan tidak ada `<script src>` yang bisa membuatnya; tautan `#bukti`, `#terlaris`, `#cara-pesan` tidak bisa dicapai dari bar (urutan Tab di 390 px: skip-link → logo → "Chat lewat Shopee" → tombol hero). Akar masalahnya sama dengan R-03. Sisi lain lolos: 0 overflow di tiga lebar, `prefers-reduced-motion: reduce` mematikan gerak, tanpa JS hero tetap tampil, ketiga foto termuat. **Tindakan:** perbaiki bersama R-03. |
| C-5 Evidence Over Claims | WARN | Dua klaim tidak sepenuhnya ditopang bukti. (1) `h1` (baris 77) menyebut "61.514 Unit kaos kaki jempol", padahal `sold_total` menjumlah semua listing termasuk aksesoris: baris 122 menempatkan "Kemasan per lusin" sebagai terlaris kedua dengan "7.000 terjual", dan `store-facts.json` mencatat `price_min` "eceran, termasuk aksesoris". (2) Alt foto pertama (baris 111) menyebut "Sepuluh warna kaos kaki jempol", sedangkan foto itu menampilkan 14 sampai 16 gulungan berlabel warna (dua pembacaan visual terpisah); angka "sepuluh" juga tidak berasal dari `store-facts.json`. **Tindakan:** ganti "Unit kaos kaki jempol" menjadi "Unit terjual" di baris 77, dan samakan alt dengan isi foto. |

### Part 1: pemindaian pola slop

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| Part 1 · Visual & Color | PASS | 0 gradient dan 0 `backdrop-filter` (dikonfirmasi `check-page.mjs` dan grep), 0 glow, 0 shadow pada elemen yang dipakai, radius 8 px (`data-radius="soft"`, baris 2). Palet: putih `#ffffff`, ink `#0a0a0a`, muted `#4a4a4a`, satu aksen `#d92b21` (baris 27-30). Tidak ada "AI default palette", "5-7 warna", "dark mode default", "skeleton as product shot". Tiga foto adalah foto produk asli, bukan ilustrasi atau tangkapan UI palsu. |
| Part 1 · Layout & Components | WARN | Tidak ada bento, "3 langkah" (Cara pesan 4 langkah, baris 139-142), 3 kolom harga, "Trusted by", atau terminal palsu. Yang mendekati pola: tiga section isi memakai kerangka sama, teks `span-7` + foto `span-5` (97-113, 117-131, 135-148), dan footer memakai tiga kolom kategori "Halaman / Belanja / Lokasi" (167-169), spesies yang sama dengan template footer. Peredamnya: ada blok `closing__cta` di atas kolom, dan alasannya tertulis (`DIRECTION-v5.md` butir 3). **Tindakan:** variasikan satu section (mis. `#terlaris` tanpa foto, dua kolom daftar) atau sebut pola teks-foto sebagai pilihan sadar. |
| Part 1 · Copywriting & Content | FAIL | Satu em dash di baris 173 (lihat R-02). Tidak ada buzzword AI, tidak ada testimoni atau statistik karangan, CTA spesifik ("Lihat buktinya", "Buka etalase", "Chat lewat Shopee"). **Tindakan:** lihat R-02. |
| Part 1 · Decorative Elements | PASS | 0 ikon set (satu-satunya `<svg>` adalah panah 12 px di CTA penutup, baris 159), 0 badge/pill, 0 garis aksen kiri, 0 ilustrasi. Satu-satunya glyph merek: `<span class="mark" data-mark="stack" aria-hidden="true">` (baris 62, 164), mask CSS 22 px. |
| Part 1 · Identity & Originality | PASS | Halaman tidak bisa ditukar dengan toko lain tanpa kehilangan isinya: `h1` berupa angka 61.514 (baris 77), tiap baris bukti membawa tanggal atau kualifikasi ("batas bawah, 8 November 2026", baris 101), ada blok provenance `#catatan-angka` (baris 171-174) yang menyebut cara angka dihitung dan asal foto. Tidak meniru Linear/Vercel/Stripe; referensi Behance dicatat beserta apa yang diambil dan dibuang. |
| Part 1 · Accessibility | PASS | Kontras dari warna hasil render di atas putih `#ffffff`: muted `#4a4a4a` 8,86:1 (14 sampai 16 px), aksen `#d92b21` 4,86:1 (83,52 px di desktop dan 8,68 px penanda `*`), putih di atas `#d92b21` 4,86:1, ink `#0a0a0a` 19,8:1. Fokus keyboard `2px solid rgb(217, 43, 33)` terukur pada setiap perhentian Tab. Ketiga `<img>` punya alt. |

### Group 1: Hard Gate

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| R-02 Copywriting (em dash) | FAIL | Tepat 1 em dash di teks: baris 173, "Shopee menampilkan angka terjual dalam bentuk bulat (“4RB+”), jadi setiap angka dibulatkan ke bawah — jumlah sebenarnya lebih tinggi." Bukan kutipan pemilik dan bukan carve-out. `e-copylint.txt` melaporkan "0 FAIL, 0 WARN", jadi linter itu tidak menangkapnya; `lint.txt` yang lebih lama justru pernah memberi WARN "em-dash habit". Catatan: ada 7 en dash (baris 104, 105 dua kali, 125, 139, 157 dua kali); R-02 hanya melarang em dash, jadi tidak dihitung sebagai pelanggaran. **Tindakan:** ganti dengan koma, mis. "... dibulatkan ke bawah, jadi jumlah sebenarnya lebih tinggi." Perbaiki di `_src/e.template.html:173` lalu regenerate. |
| R-03 Mobile Responsiveness | FAIL | Enam sub-kriteria terukur lolos: 0 overflow horizontal (`scrollWidth` 1440/390/320 sama dengan lebar viewport), teks tidak keluar kontainer, tidak ada elemen bertabrakan, tombol 44 px (`--btn-h: 44px`; "Chat lewat Shopee" 68 px), spasi konsisten. Yang gagal: navbar tidak bisa dipakai bernavigasi di ≤1023px. `assets/system.css` menyembunyikan `.nav__links` pada `@media (max-width: 1023px)`, markup `e.html:59-72` tidak punya `<button class="nav__toggle">` seperti `assets/starter.html:146-148`, dan `e.html` tidak memuat satu pun `<script src>`, jadi `assets/system.js` (yang menyambungkan tombol di baris 75) juga tidak jalan. **Tindakan:** tambahkan tombol toggle + muat `assets/system.js` dengan `defer`, atau hapus aturan sembunyi itu; kerjakan di `_src/e.template.html:68-70` dan `<head>`. |
| R-17 Data & Numbers | WARN | Semua angka yang tampil punya entri ber-`source` di `store-facts.json`: 61.514 (`sold_total`), 5.126 (`est_parcels`), 47 (`variants`), 2.500/72.000 (`price_min`/`price_max`), 4,9/26,9 rb/3,6 rb, dan lima angka `top_1`..`top_5`. Tiga ketidakcocokan: (a) baris 80 "dihitung dari 47 listing", sedangkan JSON mencatat "45 dari 47 listing punya angka terjual"; (b) baris 104 "Rp 2.500 – 72.000" membuang kualifikasi JSON "eceran, termasuk aksesoris"; (c) baris 80 memakai angka 47, besaran yang di baris 90 berarti "Varian terpantau", bukan jumlah listing. **Tindakan:** tulis "45 dari 47 listing", tambahkan "termasuk aksesoris" di baris 104, dan jangan pakai angka varian untuk menyebut jumlah listing. |
| R-23 Clarification & Visual Assets | WARN | Foto: tiga foto berasal dari listing pemilik dan bisa dilacak, `store/varian.jpg` dan dua lainnya adalah resize langsung dari `assets/img/products/2055358666-1.jpg`, `7062964666-2.jpg`, `1986083913-3.jpg` (selisih piksel rata-rata 0,2 sampai 0,4), alasannya tertulis di `DIRECTION-v5.md` bagian "Foto". Angka sudah dikonfirmasi pemilik, termasuk tiga placeholder bertanda `*`. Yang tidak terekam: glyph logo. `<span class="mark" data-mark="stack" aria-hidden="true">` (baris 62) berfungsi sebagai lockup logo di samping nama, berasal dari kit (komentar `system.css:648-649`: "the client's logo replaces both"), tanpa catatan pemilik memilihnya dan tanpa label placeholder. Nama sebagai teks (carve-out R-23) sudah terpenuhi, jadi ini bukan fabrikasi. **Tindakan:** catat keputusan mark di `DIRECTION-v5.md`, atau ganti jadi wordmark saja. |
| R-24 Navigation | PASS | Enam tujuan anchor dalam halaman semuanya resolve (diukur di browser): `#top` (58), `#bukti` (96), `#terlaris` (116), `#cara-pesan` (134), `#contact` (152, footer yang memuat jam buka di baris 157), `#catatan-angka` (171). Tiga item nav menunjuk section yang ada; kolom footer mengulang section yang sama, bukan halaman yang tidak dibangun. |
| R-25 Color Contrast | PASS | Semua teks memenuhi ambang WCAG AA: normal 4,5:1, besar 3:1. Terukur: muted `#4a4a4a` 8,86:1 (14 px `.note` dan footer legal, 16 px baris bukti), aksen `#d92b21` 4,86:1 (angka 83,52 px dan penanda `*` 8,68 px), putih di atas aksen 4,86:1 (tombol 15 px/500), ink 19,8:1. Tidak ada teks di atas gradient (halaman tanpa gradient). |
| R-26 Interactive Elements | PASS | Semua kendali punya perilaku nyata: 12 anchor dalam halaman yang tujuannya ada, 6 anchor luar ke `shopee.co.id/afitria89`, `facebook.com/afitriasock/`, dan `maps.app.goo.gl/o4pVLV9Bo6DtWJv76`; ketiga URL menjawab HTTP 200. Tidak ada `<button>` mati, tidak ada form, tidak ada link ke section yang tidak ada. |
| R-32 Keyboard Accessibility | PASS | Urutan Tab di 390 px: skip-link → logo → "Chat lewat Shopee" (nav) → "Lihat buktinya" → "Buka etalase" → "*" (tautan catatan) → "Chat lewat Shopee" (penutup) → logo footer → kolom footer. Di 1440 px tiga tautan nav ikut masuk urutan sebelum CTA. Setiap perhentian punya `outline: 2px solid rgb(217, 43, 33)`; tidak ada `outline: none` untuk elemen halaman ini; semua anchor aktif dengan Enter. |
| R-33 No File/CSS Patching via Scripts | PASS | Tidak ada skrip yang menambal CSS atau fitur. `design/tools/inject-facts.mjs` adalah langkah build data: mengganti `{{fact:key}}` dengan nilai JSON, menolak placeholder tersisa (baris 30-31), lalu menulis `e.html`. Konsekuensi yang harus diingat: **`e.html` adalah berkas hasil generate**, setiap perbaikan harus di `_src/e.template.html` lalu `node design/tools/inject-facts.mjs`; menyunting `e.html` langsung akan tertimpa. |
| R-35 Verify Before You Deliver | WARN | Tidak ada catatan click-through untuk `e.html`: `docs/TEST-LOG.md` bagian 4 berhenti pada 2026-11-17 (gerbang repo, bukan halaman ini), dan `docs/design/previews/e-consistency.txt` ada tetapi 0 byte. Audit ini menyediakan bukti jalan: 0 error konsol, 0 permintaan gagal, ketiga foto termuat setelah digulir, semua anchor resolve, urutan Tab terekam di dua lebar. **Tindakan:** tempel daftar click-through `e.html` ke `docs/TEST-LOG.md` bagian 4 sebelum halaman dinyatakan selesai. |
| R-36 No Fabricated Claims | WARN | Tidak ada klaim keamanan, kepatuhan, atau performa. Satu klaim dagang tanpa sumber: "harga partai berbeda dari harga eceran" (baris 141, di dalam `<small>` langkah 3), tidak ada di `store-facts.json`. **Tindakan:** konfirmasi ke pemilik lalu catat di JSON, atau hapus klausanya. |
| R-37 Design Direction Required | PASS | Arah ada dan tertulis: `DIRECTION-v5.md` (61 baris) merekam keputusan pemilik, satu kalimat arah, referensi Behance beserta yang dibuang, aturan angka, token, alasan tiga foto, dan empat keputusan yang menyimpang dari rencana. Penyimpangan dari "bukan foto" tidak senyap: bagian "Foto" menjelaskannya. Sisa gesekan: kalimat arah di baris 14-15 belum diperbarui (temuan lunak, bukan pelanggaran). |
| R-38 Real Content or Honest Placeholder | PASS | Tiga fakta `verified:false` tampil dengan `<sup class="fact--unverified" data-unverified>*</sup>` (baris 108, tiga kali) dan dijelaskan di `#catatan-angka` (baris 173: "Angka bertanda * belum terverifikasi: perkiraan tahap awal yang menunggu data pemilik"). Tidak ada testimoni, nama, atau angka yang dibuat-buat; tidak ada tautan hantu (semua anchor resolve). |
| R-39 Accessible Semantics & Interaction Affordances | WARN | Lolos: `cursor: pointer` terukur di semua anchor, semuanya `<a href>` native, ketiga gambar punya alt, glyph logo `aria-hidden`, hover dan active ada (`motion.css:41-47`), `prefers-reduced-motion` mematikan gerak, `<html lang="id">` (baris 2), `<title>` unik (baris 6), landmark `header`/`nav`/`main`/`footer` (59, 63, 74, 152), satu `h1` lalu `h2` lalu `h3` tanpa tingkat terlewat, viewport tidak memblokir zoom (baris 5). Yang gagal: satu kontrol hanya punya nama aksesibel "*". Tautan `<a href="#catatan-angka">*</a>` (baris 108) terukur 6x20 px dan di accessibility tree terbaca `link | *`, jadi pengguna pembaca layar mendengar "link, bintang" tanpa tahu tujuannya. **Tindakan:** beri `aria-label="Lihat catatan angka"` atau jadikan teksnya "catatan angka". |
| R-40 Performance Mechanisms | PASS | Tiga `<img>` dengan `width="800" height="800"` sama dengan ukuran aslinya (800x800 terukur), `alt` ada, `loading="lazy"` pada ketiganya (tidak ada gambar hero, jadi klausa `fetchpriority` TIDAK BERLAKU), CSS memberi `aspect-ratio: 1 / 1` (baris 49) sehingga ruang terkunci. Tidak ada script pihak ketiga di `<head>`: satu-satunya sumber pihak ketiga adalah stylesheet Google Fonts (baris 18, didahului `preconnect` baris 16-17) dan satu script inline first-party 1 baris (baris 56). Tidak ada skor Lighthouse atau angka Web Vitals yang dilaporkan. |
| R-18 / R-27 / R-28 / R-34 | TIDAK BERLAKU | R-18: tidak ada bagian testimoni, 0 nama/avatar/foto orang; bukti sosial "4,9 dari 5" dan "26,9 rb" (baris 88-89) berasal dari halaman toko (`store-facts.json`: `rating`, `reviews`). R-27: halaman statis pra-render, 0 `fetch`, 0 `<script src>`, tidak ada state kosong/muat/galat yang bisa terjadi. R-28: tidak ada FAQ (0 `<details>`, 0 `.faq`). R-34: tidak ada toggle tema, hanya satu tema terang, jadi tidak ada mode yang bisa rusak (alasan tema terang tidak tertulis: lihat R-21). |

### Group 2: Purpose-Gate

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| R-01 Color & Gradients | PASS | Tidak ada gradient, orb, atau glow; warna solid dari token (baris 27-30). Alasan warna tertulis di `DIRECTION-v5.md`: palet `white-signal-red` dari deal `start.mjs`, dengan satu perubahan sengaja `--p-muted` ke `#4a4a4a`. Aksen dipakai hanya untuk angka utama, tombol utama, penanda `*`, dan cincin fokus. |
| R-04 Icons | PASS | Tidak ada ikon set: 0 sparkle/star/lightning/orb, 0 ikon Lucide. Satu `<svg>` di halaman adalah panah 12 px di CTA penutup (baris 159), bukan ikon fitur. Glyph merek (baris 62) adalah mask CSS dan `aria-hidden`. |
| R-06 Typography | WARN | Tidak ada monospace besar, tidak ada label uppercase bertracking lebar. Typeface Red Hat Display/Text punya alasan tertulis, tetapi bentuknya prosedural: "diambil yang pertama" dari deal `start.mjs` (`DIRECTION-v5.md` baris 26-31), bukan alasan karakter merek seperti yang diminta R-06. **Tindakan:** tambah satu baris kenapa Red Hat cocok untuk nada etalase ini. |
| R-07 / R-08 / R-09 | PASS | R-07: 0 grid, blueprint, atau dot pattern; `backgrounds.css` dimuat tetapi 0 kelas `fx-`/`bg-`/`data-fx` dipakai. R-08: satu panah saja, di CTA penutup (baris 159), bukan di setiap tombol; ukurannya 12 px dan `aria-hidden`. R-09: 0 badge/pill; tidak ada pill di atas `h1` (h1 langsung dibuka `<span class="hero__num">`, baris 77). |
| R-10 / R-12 / R-13 | PASS | R-10: 0 `backdrop-filter` (dikonfirmasi `check-page.mjs`). R-12: 0 `box-shadow` pada elemen yang dipakai halaman (satu-satunya di `system.css:629` milik `.loop-pause`, tidak ada di markup). R-13: 0 glow. |
| R-14 / R-22 | TIDAK BERLAKU (R-14) · PASS (R-22) | R-14: halaman tidak memakai kartu, isinya daftar baris `.rows` (baris 100, 120, 138) dan `figure` foto. R-22: 0 ilustrasi Undraw/Storyset/3D blob; yang ada foto produk asli, bukan ilustrasi. |
| R-19 Animations | WARN | Gerak yang ada: entrance hero sekali (baris 56 memasang `m-enter`, lalu `m-enter-done` pada 700 ms) dan micro-interaction hover/press (`motion.css:34-56`). Tidak ada fade+float+scale+bounce serentak. Masalahnya: tujuan UX hanya ditulis di komentar CSS kit, tidak di dokumen halaman, dan MOTION dial tidak dideklarasikan. Terukur: `#hero-h` `opacity: 0` pada 100, 300, 500, dan 700 ms, 0,889 pada 900 ms, 1 pada 1200 ms, jadi klaim utama tidak terlihat sekitar 0,8 detik setiap muat; `motion.js` tidak dimuat sehingga tidak ada koreografi yang mempercepatnya. **Tindakan:** deklarasikan MOTION dial, lalu pertimbangkan memuat `assets/motion/motion.js` atau melepas `data-enter`/baris 56. |

### Group 3: Quality Locks

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| R-05 Layout & Page Structure | WARN | Tidak ada pola template terlarang (tanpa bento, "3 langkah", 3 kolom harga, "Trusted by", terminal palsu); footer punya blok CTA penutup, bukan 4 kolom polos. Yang tersisa: tiga section isi memakai kerangka sama (teks `span-7` + foto `span-5`, baris 97-113, 117-131, 135-148) dan semua section `--h: 1`. Keseragaman ini sekarang punya alasan tertulis (`DIRECTION-v5.md` butir 4), tetapi RHYTHM belum dideklarasikan, jadi tidak bisa diverifikasi sebagai pilihan. **Tindakan:** tulis "RHYTHM 1" di `DIRECTION-v5.md` dan sebut keseragaman itu sebagai pilihan. |
| R-11 Border Radius | PASS | Satu skala: `data-radius="soft"` (baris 2) → `--r-sm 8px`, `--r-md 12px`, `--r-lg 20px`, `--r-btn 8px` (`system.css:94`). Tombol 8 px, bukan pill; foto memakai `--r-lg` (baris 50); 0 badge/pill. |
| R-15 / R-16 | PASS | R-15: CTA spesifik, "Lihat buktinya" (82), "Buka etalase" (83), "Chat lewat Shopee" (69, 159); tidak ada "Get Started/Learn More". R-16: 0 buzzword (grep "seamless", "revolutionary", "powered", "ultimate", "cutting edge" = 0 hasil). |
| R-20 / R-30 | PASS | R-20: identitas spesifik (angka sebagai judul, baris bukti bertanggal, blok provenance, foto yang menopang klaim), hierarki jelas per section. R-30: tidak meniru produk populer; referensi Behance dicatat sebagai inspirasi urutan section, bukan template. |
| R-21 Dark Mode | WARN | Hanya tema terang yang dikirim, tanpa toggle. Palet `white-signal-red` adalah alasan merek yang tertulis, tetapi tidak ada satu baris pun yang menyatakan "tema terang adalah keputusan, bukan toggle yang ditunda"; token `--p-inv-*` (baris 29-30) disiapkan tetapi tidak dipakai. **Tindakan:** catat satu baris alasan tema tetap di `DIRECTION-v5.md`, atau bangun toggle yang berfungsi di kedua mode. |
| R-29 Color Palette | PASS | Netral (putih `#ffffff`, ink `#0a0a0a`, muted `#4a4a4a`) tidak dihitung; inti palet 1 aksen `#d92b21` (baris 27-30). Tidak ada 5+ warna. |
| R-31 Every Decision Must Have a Reason | PASS | Alasan satu baris tersedia untuk palet dan tipe (deal `start.mjs`), tiga foto dan pilihan tiap foto, CTA bukan WhatsApp, footer `closing`, dan `--h: 1` (`DIRECTION-v5.md`). Yang belum: nilai dial (lihat Liveliness) dan pembaruan kalimat arah agar cocok dengan keputusan foto. |

### Part 3: Liveliness Toolkit

| Aturan (id/nama) | Hasil | Bukti |
|---|---|---|
| Dial ENERGY/RHYTHM/MOTION dan Design Read | FAIL | Tidak ada baris dial di `DIRECTION-v5.md` (61 baris, sudah dibaca seluruhnya) maupun di dokumen lain: grep `ENERGY`, `RHYTHM`, `MOTION`, `Design Read`, `Reading this as` di `docs/design/*.md` = 0 hasil. Block 3 gate menuntut keduanya eksplisit. **Tindakan:** tulis satu baris, mis. "Reading this as: halaman profil toko untuk pembeli partai, gaya etalase putih, dial ENERGY 2 / RHYTHM 1 / MOTION 1". |
| Konsistensi dengan dial | TIDAK BERLAKU | Tidak ada dial yang diklaim, jadi tidak ada yang bisa dilanggar; konsekuensinya butir gate ini tidak bisa dijawab "ya" (lihat Delivery Gate). |
| Satu focal point per layar | WARN | Layar pertama punya dua kandidat dan yang menang bukan angka: `61.514` terukur 83,52 px warna aksen, sedangkan kalimat `h1` 143,99 px warna ink di 1440 px (di 390 px: 44 px lawan 54 px). Arah menyatakan "satu angka besar di layar pertama", tetapi angka tampil lebih kecil dari kalimatnya. **Tindakan:** naikkan `clamp()` di `.hero__num` (baris 39) atau turunkan `--ly-h1-word` sampai angka jelas lebih besar. |
| Whitespace sebagai struktur | PASS | Section diberi tinggi eksplisit `--h: 1` (baris 96, 116, 134) di atas `height: calc(var(--h,1) * 100svh)` (`system.css:223`), dengan jarak antar blok dari token `--s-*` (baris 43, 45); ruang kosong adalah unit komposisi, bukan sisa. |
| Satu aksen yang disengaja | PASS | Satu aksen `#d92b21` untuk empat peran saja: angka utama (baris 42), tombol primer (28), penanda `*` (52), cincin fokus (`system.css:200`). Tidak ada aksen di latar, border, atau ikon. |
| Identity motif | WARN | Gestur yang berulang adalah pola kit: nama baris + `<small>` kualifikasi + nilai rata kanan (baris 101-106, 121-125), dan pola teks-kiri/foto-kanan di tiga section. Yang khas halaman ini hanya penanda `*` (tiga kali, baris 108). **Tindakan:** ulangi satu gestur milik produk ini (mis. bentuk belahan jempol sebagai penanda bagian) atau sebut pola teks-foto sebagai motif di `DIRECTION-v5.md`. |

### Delivery Gate (wajib)

Kutipan ketentuan dari rulebook (baris 664-671):

> Run this gate BEFORE delivering. Output its status with your deliverable as a **PASS/FAIL report**: one line per item, and every `PASS` backed by concrete evidence ... If any item is **FAIL** (or any answer is **yes**), do not deliver: fix it first, then re-run. A report containing a FAIL must never be shipped.

> The gate has four blocks: Hard Gate (absolute), Purpose-Gate (technique + written reason), Liveliness (dials + levers), Craftsmanship & Quality Locks (C-1..C-5 plus the consistency locks R-05, R-11, R-15, R-16, R-20, R-21, R-29, R-30, R-31).

| Blok | Hasil | Bukti ringkas |
|---|---|---|
| Block 1: Hard Gate | FAIL | Dua jawaban "ya": em dash di baris 173 (R-02), dan navbar tanpa tautan bagian di ≤1023px karena `.nav__toggle` tidak ada (R-03, terukur di 390 dan 320 px). Jawaban lain "tidak": angka punya sumber, tidak ada testimoni karangan, anchor nav nyata, kontras teks lolos, tidak ada kontrol mati, tidak ada FAQ, keyboard dan fokus jalan, tanpa tambalan CSS, tanpa klaim karangan, arah tertulis, semantik dokumen lengkap, media punya dimensi. |
| Block 2: Purpose-Gate | FAIL | Satu jawaban "ya": typeface dipilih lewat deal kit tanpa alasan karakter merek (R-06). Ditambah R-19 (tujuan gerak tidak tertulis di dokumen halaman). Teknik lain bersih: tanpa gradient, glass, glow, shadow, ikon set, badge, ilustrasi, kartu; satu panah di CTA penutup. |
| Block 3: Liveliness | FAIL | Dua jawaban "tidak": dial tidak dideklarasikan, dan Design Read tidak pernah ditulis. Focal point dan identity motif juga WARN, jadi blok ini belum bisa "ya" seluruhnya. |
| Block 4: Craftsmanship & Quality Locks | FAIL | Dua jawaban "ya": C-2 (skip-link menuju `#top`, tidak melewati nav) dan C-4 (tautan nav hilang di breakpoint ≤1023px). C-5 dan R-05 dinilai WARN, bukan "ya": tidak ada angka karangan, tetapi h1 dan satu alt tidak sepenuhnya ditopang bukti. |
| **Delivery Gate keseluruhan** | **FAIL** | Sesuai kalimat gate, satu FAIL berarti halaman belum boleh dikirim. `check-page.mjs` PASS tidak menggantikan gate ini: ia hanya memeriksa kontrak isi, bukan 40 aturan. |

### WAJIB DIPERBAIKI

Hanya pelanggaran Hard Gate. Jangan menyunting `e.html` langsung: berkas itu hasil generate, perbaiki di `_src/e.template.html` (nomor barisnya sama) lalu jalankan `node design/tools/inject-facts.mjs`.

1. **R-02, em dash di `e.html:173`.** Teks sekarang: "dibulatkan ke bawah — jumlah sebenarnya lebih tinggi." Ganti dengan koma atau titik dua, mis. "dibulatkan ke bawah, jadi jumlah sebenarnya lebih tinggi." Sumber yang harus diubah: `docs/design/previews/_src/e.template.html:173`.
2. **R-03, navbar tanpa tautan di ≤1023px, `e.html:59-72`.** Tambahkan `<button class="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">` (markup contoh: `docs/design/previews/assets/starter.html:146-148`) di dalam `.nav__bar`, dan muat `assets/system.js` dengan `defer` karena skrip itulah yang menyambungkan tombol (baris 75) dan menutup sheet dengan Escape. Alternatif: hapus aturan `@media (max-width: 1023px) { .nav__links { display: none } }` sehingga tautan tetap tampil dan bisa digeser. Ubah di `_src/e.template.html:68-70` dan bagian `<head>`.

### Catatan tambahan dan batas audit

- **Gerbang otomatis tidak cukup.** `check-page.mjs` PASS (13 fakta, 3 penanda `*`) dan `e-copylint.txt` 0 FAIL/0 WARN, tetapi keduanya tidak menangkap em dash, navbar mobile, dan dua ketidakcocokan angka di R-17.
- **Dokumentasi aset tidak konsisten.** `assets/img/store/index.json` menyatakan foto berasal dari "panen 8 Nov 2026" milik pemilik, sedangkan `docs/design/SHOPEE-PHOTOS.md` (versi 08:10) mencatat dua jalur panen otomatis ditolak Shopee dan foto masih menunggu unduhan pemilik. Isi fotonya sendiri mendukung klaim pemilik: `lusin.jpg` memuat rajutan "AFITRIA", dan ketiga berkas adalah resize langsung dari `assets/img/products/`. Yang perlu dibereskan hanya catatan prosedurnya, supaya asal foto bisa dipertahankan kalau ditanya.
- **Di luar teks rulebook, terukur:** batas tombol sekunder (`border-color: var(--line-strong)`, `system.css:154` = 20% ink ≈ `#cccccc`) sekitar 1,6:1 terhadap putih. R-25 hanya mengatur kontras teks, jadi ini tidak dihitung sebagai pelanggaran, tetapi WCAG 1.4.11 meminta 3:1 untuk batas kontrol.
- **Metadata:** `og:image` di baris 11 memakai jalur relatif (`assets/img/store/varian.jpg`). Sebagian perayap sosial mengabaikan jalur relatif; sebaiknya absolut saat dideploy. Tidak ada aturan rulebook yang mengaturnya.
- **Batas:** tidak ada pengukuran Lighthouse atau data lapangan (LCP/INP/CLS), tidak diuji di perangkat fisik atau jaringan lambat, dan tidak diuji dengan pembaca layar nyata (semantik diperiksa lewat accessibility tree Chrome). Angka kontras dihitung dari `getComputedStyle` saat render, bukan dari color picker pada tangkapan layar. Foto diperiksa dengan pembacaan visual, bukan metadata EXIF.
