# Afitria Socks — Web Profil, Katalog Interaktif & Asisten Produk AI (MVP)

**Capstone Project Asah 2026 (Dicoding & GoTo) — Tim A26-CS195**

Repositori ini berisi kode sumber purwarupa (*Minimum Viable Product*) aplikasi web responsif untuk **Afitria Socks**, UMKM manufaktur dan distribusi kaos kaki jempol berbahan nilon (varian muslimah dewasa dan motif anak) yang berlokasi di Babelan, Kabupaten Bekasi[cite: 2, 3].

## Latar Belakang & Solusi
Pengelola operasional Afitria Socks mengalami pemborosan waktu kerja karena harus menjawab pertanyaan spesifikasi produk yang berulang (bahan nilon, panjang cm, ketebalan, elastisitas, ukuran) satu per satu di WhatsApp, sekaligus memilah pembeli eceran dan calon pembeli partai besar secara manual[cite: 2].

Aplikasi ini menyelesaikan masalah tersebut melalui satu alur terpadu:
1. **Profil Produsen & Katalog Interaktif:** Menampilkan informasi pabrik langsung tangan pertama serta rekomendasi spesifikasi produk hasil olahan tim Data Science[cite: 4, 82].
2. **Widget Asisten Informasi Produk (AI):** Mengenali maksud penanya ke dalam 4 kategori *intent* (`tanya_produk`, `beli_eceran`, `order_grosir`, `lainnya`) dan menjawab detail spesifikasi secara otomatis menggunakan arsitektur *Retrieval-Augmented Generation* (RAG)[cite: 5, 13].
3. **Pemilahan & Routing Pembeli Otomatis:**
   - **Pembeli Eceran** diarahkan langsung ke etalase resmi Shopee `afitria89`[cite: 3, 13].
   - **Calon Pembeli Partai Besar (Grosir)** diarahkan mengisi formulir kebutuhan tervalidasi (nama, varian, jumlah lusin) yang otomatis membuka *Click-to-WhatsApp* ke pengelola dengan format pesan terstruktur[cite: 3, 13].

## Arsitektur & Pembagian Modul
- `/frontend` — Antarmuka web responsif (*React, TypeScript, Vite, Tailwind CSS, Axios*)[cite: 12]
- `/backend-gateway` — API Gateway, validasi skema (*Joi*), generator routing WhatsApp, & pencatatan log inferensi (*Node.js, Express.js, PostgreSQL/MySQL*)[cite: 5, 12, 33]
- `/ai-service` — Layanan klasifikasi *intent* & asisten RAG (*Python, FastAPI, FAISS/ChromaDB, Gemini API*)[cite: 5, 11]
- `/data-science` — *Data wrangling* etalase publik Shopee, EDA, dan dataset teks sintetis 4 *intent* (*Python, Pandas, Scikit-Learn*)[cite: 4, 11]
- `/shared-contracts` — Spesifikasi kontrak REST API dan *mock data* antar-divisi[cite: 8, 14]

## Tim Pengembang (A26-CS195)
- **Full-Stack:** Rafdi Muliawan (Leader), Arizal Shaktiantoro[cite: 2]
- **AI Engineer:** Philip Filadelphia Tomasui, I Komang Bagus Danendra Dharma Putra[cite: 2]
- **Data Science:** Ni Made Indri Cahyani, Ni Putu Diah Pramisara Putri[cite: 2]
