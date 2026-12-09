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

## Halaman profil statis di `/profil/`

`public/profil/` adalah salinan apa adanya dari `docs/design/previews/e.html` (halaman profil v5
yang sudah lolos audit desain) beserta aset yang dipakainya: `assets/system.css`, `assets/system.js`,
`assets/ui/cards.css`, `assets/motion/`, `assets/backgrounds/backgrounds.css`,
`assets/layout/layout.css`, `assets/icons/icon.css`, `assets/moments/` (`moments.js` dan `lib.js`
diimpor `system.js` saat jalan, `word-highlight/` adalah moment yang dipakai halaman) dan
`assets/img/store/` (tiga foto + favicon).

Vite menyalin `public/` ke `dist/` tanpa mengubahnya, jadi host statis menyajikan
`dist/profil/index.html` di `/profil/`; `vite dev` dan `vite preview` memetakan rute itu lewat
plugin kecil di `vite.config.ts` (fallback SPA mereka menjawab `/profil/` dengan shell aplikasi).

Jangan menyunting isi `public/profil/`. Kalau `e.html` berubah, salin ulang seluruh berkasnya
(dengan struktur dan nama yang sama) lalu jalankan tes: `src/profil/profil-page.test.ts` gagal
begitu salinan itu menyimpang dari `docs/design/previews/e.html`, ada path aset absolut, atau ada
berkas aset yang hilang.
