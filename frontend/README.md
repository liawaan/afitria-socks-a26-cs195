# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Struktur Halaman Single-Page (`/`)

Desain v5 telah digabungkan langsung menjadi aplikasi React *single-page* di `src/App.tsx` (rute statis lama `/profil/` telah dihapus):
- **Hero & Metrik Toko** (`App.tsx`) — logo transparan Afitria Socks, profil produsen tangan pertama, & 3 metrik toko (`.hero-metrics`).
- **Gallery Produk** (`src/components/ProductGallery.tsx` + `src/data/gallery.ts`) — grid 4 kolom produk pilihan dengan tautan Shopee.
- **Cara Pemesanan** (`src/components/HowToOrder.tsx`) — panduan eceran (Shopee) & partai besar (Form), plus shortcut Afitria AI.
- **Form Pesan Partai Besar** (`src/components/WholesaleForm.tsx`) — validasi input, kotak persetujuan privasi UU PDP (`src/data/site.ts`), skor prioritas lead (`Panas`/`Hangat`/`Dingin`), pratinjau pesan WhatsApp, dan tombol Salin Pesan.
- **Pop-up Melayang Afitria AI** (`src/components/AssistantWidget.tsx`) — terhubung ke `/api/v1/assistant/query` dengan dukungan tombol aksi `shopee`, `form`, `clarify`, `handoff`, dan `decline`.

Seluruh warna dipusatkan pada `src/styles/tokens.css` (lolos kontras WCAG AA ≥ 4.5:1, `RAW_HEX=0`).
