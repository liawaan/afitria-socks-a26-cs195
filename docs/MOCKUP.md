# MOCKUP.md, Afitria Socks (A26-CS195)

ASCII wireframes for every section, desktop (1280 px) and mobile (375 px). This is the visual
plan agreed before implementation, per the Capstone Side Quest item "Membuat App Mockup sebagai
representasi visual desain sebelum memulai pengembangan". The implemented page follows it:
same section order, same diptych rhythm, same accent footprint.

Legend: `=` and `-` are hairlines and 2 px rules, `#` is the accent fill (the only one),
`[ ]` is a button or chip, `( )` is an input, `{ }` is a panel surface, `...` is body copy.

---

## 1. Hero (`#beranda`)

Desktop, 7/5 split. Text left, an index plus the store proof right.

```
+-----------------------------------------------------------------------------+
| AFITRIA SOCKS                                  [ Pesan partai besar ]       |
| Produsen kaos kaki jempol (nilon), Babelan, Bekasi                          |
+-----------------------------------------------------------------------------+
|                                                       |                     |
| Kaos kaki jempol nilon, produksi sendiri di Bekasi    | =================== |
|                                                       | Isi halaman         |
| Varian muslimah dewasa dan motif anak. Eceran lewat   | ------------------- |
| Shopee, partai besar langsung ke pengelola.           | Katalog produk      |
|                                                       | ------------------- |
| [### Isi formulir partai besar ###] [ Beli eceran ]   | Spesifikasi ...     |
|                                                       | ------------------- |
|                                                       | Tanya asisten       |
|                                                       | ------------------- |
|                                                       | Formulir partai...  |
|                                                       | ------------------- |
|                                                       | Rating 4,9 dari     |
|                                                       | 26,9RB penilaian    |
|                                                       | Data etalase publik |
+-------------------------------------------------------+---------------------+
```

Mobile: one column, headline, lede, the two stacked full-width CTAs, then the index list, then
the proof line. The header CTA stays in the top row; no sticky bar while the hero is visible.

```
+-----------------------------+
| AFITRIA SOCKS  [ Pesan... ] |
| Produsen kaos kaki jempol   |
+-----------------------------+
| Kaos kaki jempol nilon,     |
| produksi sendiri di Bekasi  |
|                             |
| Varian muslimah dewasa dan  |
| motif anak. Eceran lewat    |
| Shopee, partai besar ...    |
|                             |
| [### Isi formulir ######]   |
| [ Beli eceran di Shopee  ]  |
|                             |
| =========================== |
| Isi halaman                 |
| Katalog produk              |
| Spesifikasi dan ukuran      |
| Tanya asisten               |
| Formulir partai besar       |
| Rating 4,9 dari 26,9RB ...  |
+-----------------------------+
```

---

## 2. Profil produsen (`#profil`)

Desktop, 5/7 split with the facts left (opposite side from the hero text). Facts are a `<dl>`
with hairlines, not cards.

```
+-----------------------------------------------------------------------------+
| --------------------- | Profil produsen                                     |
| Lokasi workshop       |                                                     |
| Jl. Raya Pd. Ungu ... | Afitria Socks memproduksi kaos kaki jempol dan      |
| --------------------- | kaos kaki motif anak di Babelan, Kabupaten Bekasi.  |
| Kanal eceran          | Produk dijual eceran lewat etalase Shopee dan       |
| Shopee afitria89 ...  | partai besar lewat pengelola.                       |
| --------------------- |                                                     |
| Kanal grosir          | Untuk pembelian eceran, silakan buka etalase ...    |
| WhatsApp pengelola... | Untuk kebutuhan reseller atau toko, isi formulir ...|
| --------------------- |                                                     |
| Jam operasional       | Sumber: wawancara PIC dan data publik etalase ...   |
| Senin sampai Sabtu... |                                                     |
| --------------------- |                                                     |
+-----------------------------------------------------------------------------+
```

Mobile: heading first, the two paragraphs, the source line, then the facts list stacked.

---

## 3. Katalog interaktif (`#katalog`)

Full width. Heading, a search field and filter chips, a live result count, then ruled rows.
Rows are not cards: no image, no icon, no border box, just a hairline between products.

```
+-----------------------------------------------------------------------------+
| Katalog                                                                     |
|                                                                             |
| Cari produk                        Saring katalog                           |
| ( Contoh: motif anak        )      [Semua][Muslimah][Motif anak][Lainnya]   |
|                                                                             |
| 47 produk ditampilkan                                                       |
| =========================================================================== |
| Muslimah dewasa                          Rp 40.000                          |
| Kaos kaki muslimah polos motif ...       Lihat di Shopee                    |
| Detail                                                                      |
| --------------------------------------------------------------------------- |
| Motif anak                               Rp 25.000                          |
| Kaos kaki motif anak karakter ...        Lihat di Shopee                    |
| Detail                                                                      |
| --------------------------------------------------------------------------- |
| ... 45 more rows, one per product ...                                       |
| =========================================================================== |
| Harga eceran dari etalase Shopee; harga partai besar dikonfirmasi pengelola.|
+-----------------------------------------------------------------------------+
```

States: loading shows "Memuat katalog…" plus four skeleton rules; error shows the message and a
"Coba lagi" button; filtered to nothing shows the message and "Tampilkan semua". Opening
"Detail" reveals a definition list with `Bahan` and `Ukuran`, or "Belum dikonfirmasi PIC".

Mobile: the search field full width, chips wrap to two rows, each row stacks price above the
Shopee link.

---

## 4. Spesifikasi dan panduan ukuran (`#spesifikasi`)

Honest gap section: no DS analysis exists, so no numbers are shown.

```
+-----------------------------------------------------------------------------+
| Spesifikasi dan panduan ukuran                                              |
|                                                                             |
| Panduan ukuran per varian belum tersedia.       | Panjang per varian  Belum |
| Kami belum menerima hasil analisis ukuran,      | ------------------------ |
| jadi halaman ini tidak menampilkan angka        | Ketebalan          Belum |
| perkiraan.                                      | ------------------------ |
|                                                 | Elastisitas        Belum |
| Informasi yang belum ada tidak kami isi dengan  | ------------------------ |
| perkiraan. Silakan tanyakan lewat asisten ...   | Rekomendasi        Belum |
|                                                 | ------------------------ |
| [ Tanya lewat asisten ]                         |                          |
+-----------------------------------------------------------------------------+
```

When DS delivers `rekomendasi.json` (Phase 3), this placeholder becomes the rendered guide.
Until then it states the gap rather than inventing cm measurements.

---

## 5. Asisten informasi produk (`#asisten`)

Desktop, 5/7 split. Left: heading, hint, sample question chips. Right: a page-2 panel with the
transcript, then the input row.

```
+-----------------------------------------------------------------------------+
| Asisten informasi        | { Percakapan dengan asisten                   }   |
| produk                   | {                                             }   |
|                          | { Anda                                        }   |
| Tanya spesifikasi ...    | { Bahannya apa?                               }   |
|                          | { Asisten                                     }   |
| Contoh pertanyaan        | { Kaos kaki Afitria Socks berbahan nilon.     }   |
| [Bahannya apa?]          | {                                             }   |
| [Bisa kirim hari ini?]   | { ... transcript grows, aria-live polite ...  }   |
| [Saya mau pesan 20 lusin]| {                                             }   |
|                          | { [ Buka etalase Shopee ]                     }   |
|                          | {                                             }   |
|                          | Pertanyaan Anda                               |
|                          | ( Contoh: bahannya nilon?      ) [ Kirim ]    |
+-----------------------------------------------------------------------------+
```

Action rendering: `action=shopee` shows a Shopee button; `action=form` shows a button that
scrolls to the form and focuses the name field; `action=decline` shows three options (ask about
specs, open Shopee, open the form). On failure the transcript gets a retry line and a
"Coba lagi" button, never a dead state.

Mobile: heading and chips first, transcript panel below, then the input and a full-width send
button.

---

## 6. Form partai besar (`#form-partai-besar`)

The only accent-filled conversion in the page. Desktop 7/5: form left, message preview right.

```
+-----------------------------------------------------------------------------+
| Pesan partai besar                                                          |
| Isi data di bawah, lalu kirim lewat WhatsApp pengelola. Data hanya dipakai  |
| untuk pesanan ini.                                                          |
|                                                       |                     |
| Nama                                                  | { Pratinjau pesan } |
| (                                             )       | {                 } |
|                                                       | { Pratinjau pesan } |
| Varian                                                | { akan muncul di  } |
| ( Pilih varian                            v )         | { sini setelah    } |
|                                                       | { formulir        } |
| Jumlah (lusin)                                        | { dikirim.        } |
| ( 12                                          )       | {                 } |
|                                                       | {                 } |
| [### Buka WhatsApp pengelola ###]                     |                     |
+-------------------------------------------------------+---------------------+
```

After a successful lead the right panel shows the exact message, the order reference, a
"Salin pesan" button and a WhatsApp link, and the status line says "Pesan disiapkan. Jika
WhatsApp tidak terbuka, salin pesannya." If the popup is blocked, the copy path is the
fallback. Errors map back to the field with `aria-invalid` and a message under it; a 502 shows
"Nomor WhatsApp pengelola belum diatur di server" and no raw error code.

Mobile: heading, intro, form fields stacked full width, submit full width, preview panel below.

---

## 7. Footer (Ft4 dense colophon)

```
+-----------------------------------------------------------------------------+
| ==========================================================================  |
| AFITRIA SOCKS                          | Alamat workshop                   |
| Data katalog berasal dari etalase      | Jl. Raya Pd. Ungu Permai ...      |
| publik Shopee afitria89.               | Kanal                             |
| Afitria Socks, Babelan, Kab. Bekasi.   | [Buka etalase Shopee afitria89]   |
|                                        | WhatsApp pengelola dan halaman    |
|                                        | Facebook afitriasock              |
|                                        | Senin sampai Sabtu 08.00-16.00... |
+-----------------------------------------------------------------------------+
```

Mobile: wordmark, source note and rights, then the address and channel block. Bottom padding is
reserved for the mobile CTA bar.

---

## 8. Mobile sticky CTA (after the hero scrolls past)

```
+-----------------------------+
|                             |
| ... page content ...        |
|                             |
+-----------------------------+
| [### Pesan partai besar ##] |  <- fixed, 44 px+, no overlap with hero CTA
+-----------------------------+
```

Hidden while the hero is in view, hidden at `md` and up, and the footer reserves its height so
no content is ever covered.

---

## Responsive summary

| Width | Behaviour |
|---|---|
| 320 to 639 px | single column, stacked CTAs, chips wrap, rows stack, sticky CTA after hero |
| 640 to 1023 px | same single column with wider padding; catalog rows split price to the right |
| 1024 px and up | 7/5 and 5/7 diptychs alternate; catalog rows are a two-column ruled list |
| 1440 px | content capped at 72 rem, extra space stays as margin |
