# Afitria Socks — Web Profil, Katalog Interaktif & Asisten Produk AI (MVP)

**Capstone Project Asah 2026 (Dicoding & GoTo) — Tim A26-CS195**

Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi.

## Latar Belakang & Solusi
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual.

Aplikasi ini menyelesaikan masalah tersebut melalui satu alur terpadu:
1. **Profil Produsen & Katalog Interaktif:** Menampilkan informasi pabrik langsung tangan pertama serta rekomendasi spesifikasi produk hasil olahan tim Data Science.
2. **Widget Asisten Informasi Produk (AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG).
3. **Pemilahan & Routing Pembeli Otomatis:**
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`.
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur.

## Arsitektur & Pembagian Modul
- `/frontend` — Antarmuka web responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), generator routing WhatsApp, & pencatatan log inferensi (*Node.js, Express.js, PostgreSQL/MySQL*)
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, FAISS/ChromaDB, Gemini API*)
- `/data-science` — *Data wrangling* etalase publik Shopee, EDA, dan dataset teks sintetis 4 *intent* (*Python, Pandas, Scikit-Learn*)
- `/shared-contracts` — Spesifikasi kontrak REST API dan *mock data* antar-divisi

## Tim Pengembang (A26-CS195)
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri
