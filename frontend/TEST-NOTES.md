# Frontend test notes, Phase 2 (Task 0.4 and Tasks 2.1 to 2.6)

Owner: child B (FS frontend). Branch: `feat/fs-mvp`. No git commands were run and no server
was started; the gateway integration and the browser pass are the parent's Task 2.7.

## 1. Environment observed

| Item | Value |
|---|---|
| Node | v26.12.1 |
| npm | 12.0.2 |
| Vite | 8.3.8 |
| TypeScript | ~7.0.2 |
| Vitest | 2.1.9 |
| Tailwind | 3.4.19 (v3, PostCSS) |

## 2. Task 0.4, Tailwind and Vitest wiring

Files: `tailwind.config.js` (content paths, token-backed colours, fonts, font sizes, radius, z),
`src/index.css` (base layer plus component classes), `src/styles/tokens.css` (imported first in
`src/main.tsx`), `vite.config.ts` (jsdom, globals, setup file), `src/test/setup.ts`
(`@testing-library/jest-dom/vitest`), `index.html` (lang, title, description, font links).

The previous Tailwind warning (`content missing`) is gone: the production CSS now emits the
theme utilities (12.88 kB, 3.85 kB gzip) instead of the near-empty base sheet.

## 3. Commands run, with observed output

```
cd frontend
$ npx vitest run
 ✓ src/lib/chat.test.ts (5 tests)
 ✓ src/lib/api.test.ts (2 tests)
 ✓ src/lib/lead.test.ts (13 tests)
 ✓ src/lib/catalog.test.ts (5 tests)
 ✓ src/components/widgets.test.tsx (5 tests)
 Test Files  5 passed (5)
      Tests  30 passed (30)

$ npx tsc -b
(no output, exit 0)

$ npx tsc --noEmit
(no output, exit 0; note: the root tsconfig is a project-references stub,
 so `tsc -b` above is the check that actually compiles src and vite.config)

$ npm run build
vite v8.3.8 building client environment for production...
✓ 26 modules transformed.
dist/index.html                   0.97 kB │ gzip:  0.50 kB
dist/assets/index-...css         12.98 kB │ gzip:  3.88 kB
dist/assets/index-...js         245.19 kB │ gzip: 75.37 kB
✓ built in 423ms

$ grep -rInE "#[0-9a-fA-F]{3,6}\b|rgb\(|oklch\(" src --include='*.tsx' --include='*.ts' | grep -v tokens.css
(no output; exit 1 = no match)
```

The colour guard is empty. All colour values live in `src/styles/tokens.css` only.

## 4. Test coverage

| File | Covers |
|---|---|
| `src/lib/api.test.ts` | POST `/leads/wholesale`, typed response, 400 envelope surfaced as `message` and `status` |
| `src/lib/catalog.test.ts` | variant filter, case-insensitive search, empty query, empty result, `formatRupiah(40000) === 'Rp 40.000'` |
| `src/lib/chat.test.ts` | append order, action and links preserved, error message mentions the form, history never mutated, action mapping |
| `src/lib/lead.test.ts` | name 0/1/61 chars, missing and unknown variant, dozens 0, -3, 1.5, abc, 501, boundaries 1 and 500, `toLeadRequest` trims and converts |
| `src/components/widgets.test.tsx` | jsdom render of the whole `App` with a mocked fetch: catalog rows, live result count, unconfirmed spec labels, variant filter narrowing, catalog error state plus retry; `AssistantWidget`: reply rendered verbatim with the Shopee action link, and the failure state leaving a retry button |

Component tests run in jsdom with `fetch` stubbed, so no server is required. The real browser
pass (320/375/414/768/1280 widths, keyboard walk, end-to-end flow) is still Task 2.7.

## 5. Deviations from the plan, and why

1. **Vitest config typing.** The plan's `vite.config.ts` uses `defineConfig` from `vite` plus
   `/// <reference types="vitest" />`. With Vite 8 and Vitest 2 the augmentation no longer
   applies, and `tsc -b` failed with TS2769 (`test` not in `UserConfigExport`). The config now
   uses a local `UserConfig & { test: ... }` type. Runtime behaviour is unchanged; Vitest reads
   the same object. Importing `vitest/config` was also tried and failed with a Vite 5 vs Vite 8
   `PluginOption` type mismatch.
2. **Copy adjusted for the repo anti-slop rulebook (R-02).** The plan's `site.ts` contained em
   dashes; the rulebook bans them in any text the agent writes. Replaced with commas, colons and
   "sampai". `form` became `formulir` so every UI string is Indonesian. All claims are unchanged.
3. **Extra state strings.** Every visible string must live in `site.ts`, so loading, error,
   retry, empty, copy and server-error strings were added there rather than inline in components.
4. **No product images.** The verified harvest has titles, prices and links, no photographs, so
   catalog rows are text-led. Task 2.4's lazy image requirements are therefore not applicable;
   adding a placeholder photo would invent an asset (anti-slop R-23).
5. **Specification section placeholder.** Phase 3 Task 3.1 owns `rekomendasi.json` and the
   renderer. Phase 2 ships the documented section order with an honest gap statement ("Belum
   tersedia") and no numbers, per the task rule about missing DS data.
6. **Form variants.** `WholesaleForm` fetches `/catalog` itself for the variant list so the
   component is self-contained and Task 2.4's "CatalogSection fetches in an effect" stays true.
   That is two catalog requests on first load; a single shared fetch is a candidate refactor.
7. **Address spelling.** The plan's `site.ts` uses "Bahagia"; the recon note in the same plan
   uses "Bahagian". Kept the `site.ts` value and flagged it here for the PIC to confirm before
   deploy.
8. **Fixed light theme.** No dark toggle. The printed-paper identity is the stated brand reason
   (anti-slop R-21), so a second unverified theme is not shipped.

## 6. Not run here (by design)

- `backend-gateway` was not started and no request reached port 8080. All client tests mock
  `fetch`.
- No browser, no screenshots, no CDP emulation. Task 2.7 (320/375/414/768/1280 checks, keyboard
  walk, contrast spot check in the browser, end-to-end flow) is the parent's verification.
- No git commands.

## 7. Files created or changed under `frontend/`

```
tailwind.config.js
index.html
vite.config.ts
src/main.tsx
src/index.css
src/App.tsx
src/styles/tokens.css
src/test/setup.ts
src/data/site.ts
src/lib/api.ts        src/lib/api.test.ts
src/lib/catalog.ts    src/lib/catalog.test.ts
src/lib/chat.ts       src/lib/chat.test.ts
src/lib/lead.ts       src/lib/lead.test.ts
src/components/CatalogSection.tsx
src/components/AssistantWidget.tsx
src/components/WholesaleForm.tsx
src/components/MobileCta.tsx
src/components/widgets.test.tsx
```

Removed: the Vite starter `src/App.css`, `src/assets/*` (hero and logo placeholders) and
`public/favicon.svg`, `public/icons.svg`, all unused after the redesign.
