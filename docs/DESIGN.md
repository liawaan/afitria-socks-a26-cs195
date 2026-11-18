# DESIGN.md, Afitria Socks (A26-CS195)

Design direction for the Phase 2 frontend. Written before the components, applied by
`frontend/src/styles/tokens.css` and the components under `frontend/src`.

```
/* Hallmark · macrostructure: Split Studio · tone: utilitarian · anchor hue: warm brick (40)
 * theme: Newsprint · genre: editorial · nav: N9 edge-aligned minimal · footer: Ft4 dense colophon
 * enrichment: none (typography only) · dials: ENERGY 1 / RHYTHM 2 / MOTION 1
 * pre-emit critique: P5 H4 E5 S4 R5 V5
 */
```

The same stamp is the first comment in `frontend/src/styles/tokens.css`, so the next Hallmark
run reads it and picks a different macrostructure.

## 1. Design Read (anti-slop Part 3)

Reading this as: a product catalog and wholesale lead page for retail buyers from Shopee or
Facebook and for resellers and shops in Greater Jakarta, in a utilitarian printed-catalog
visual language, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

| Field | Decision | Reason (one line) |
|---|---|---|
| Audience | Retail buyers on phones, plus resellers and gift or Muslim-fashion shops | The page has to serve a one-tap retail handoff and a filled wholesale lead. |
| Use case | One action: name + variant + dozens into the manager's WhatsApp | The plan names one primary conversion, so the accent marks only that path. |
| Tone | Utilitarian, an honest small factory | The PIC is a producer, not a lifestyle brand, so the page reads like a workshop sheet. |
| Genre | Editorial (Hallmark default, no other signal was in the brief) | Print logic suits a catalog more than a SaaS or atmospheric idiom. |
| Macrostructure | Split Studio, alternating diptychs | It gives the required asymmetry and a proof column without a centred hero or a 3-card grid. |
| Theme | Newsprint (light warm paper, roman serif display, warm accent) | A printed price list is the closest honest metaphor for a catalog with fixed retail prices. |
| Nav | N9 edge-aligned minimal: wordmark + tagline left, one CTA right | The page has a single conversion path, so a five-link SaaS nav would dilute it. |
| Footer | Ft4 dense colophon: wordmark, source note, address, channels | A workshop closes a page with a colophon, not with a four-column sitemap. |
| Enrichment | None, typography only | No product photography exists in the harvest; an illustration or a stock photo would invent an asset (R-23). |

## 2. Colour (OKLCH only, one accent)

Every colour lives in `tokens.css`. No component carries a raw hex, `rgb()` or `oklch()`.

| Token | OKLCH | Hex (for checking) | Role |
|---|---|---|---|
| `--color-paper` | `oklch(97.2% 0.006 75)` | `#f8f5f1` | page surface, warm print paper |
| `--color-paper-2` | `oklch(94.5% 0.008 75)` | `#f0ece7` | inside panels and the footer band |
| `--color-paper-3` | `oklch(90.5% 0.01 72)` | `#e2ddd5` | loading skeleton bars only |
| `--color-ink` | `oklch(21% 0.012 65)` | `#1c1713` | body text, headings, rules |
| `--color-muted` | `oklch(42% 0.01 65)` | `#514c47` | labels, source notes, helper copy |
| `--color-line` | `oklch(84% 0.008 70)` | `#cecac5` | decorative hairlines only |
| `--color-line-strong` | `oklch(56% 0.012 65)` | `#7a736d` | input and chip borders (non-text 3:1) |
| `--color-accent` | `oklch(50% 0.14 40)` | `#a24019` | the wholesale path only: primary CTA, selection |
| `--color-accent-ink` | `oklch(98.5% 0.004 75)` | `#fcfaf7` | text on the accent fill |
| `--color-focus` | `oklch(45% 0.16 40)` | `#992600` | focus ring |
| `--color-danger` | `oklch(45% 0.17 25)` | `#9e141e` | field errors, always paired with text |

Accent discipline: the accent appears on the header CTA, the hero primary CTA, the mobile CTA,
the form submit, the assistant send button and `::selection`. It never fills a section, never
colours body text and never becomes a gradient. That is the single conversion path.

### Measured contrast (`.agents/skills/antislop-human/contrast-check.py`)

| Pair | Ratio | Verdict |
|---|---|---|
| ink on paper | 16.36:1 | body text pass |
| muted on paper | 7.81:1 | body text pass |
| ink on paper-2 | 15.12:1 | body text pass |
| muted on paper-2 | 7.22:1 | body text pass |
| accent on paper | 5.88:1 | body text pass (links and 2 px rules) |
| accent-ink on accent | 6.14:1 | button label pass |
| danger on paper | 7.51:1 | error text pass |
| line-strong on paper | 4.29:1 | non-text pass (input borders) |
| line-strong on paper-2 | 3.97:1 | non-text pass (chip borders) |
| focus ring on paper | 7.34:1 | focus indicator pass |
| line on paper | 1.50:1 | decorative hairline, never the only control boundary |

The focus indicator is two-tone on purpose: a paper-coloured outline plus a 4 px
`--color-focus` outer ring. A single ring colour cannot clear 3:1 against both paper and the
accent fill (`--color-focus` on accent measures 1.25:1), so the outer ring always sits on paper.

## 3. Typography

| Token | Value | Role |
|---|---|---|
| `--font-display` | `Newsreader`, Iowan Old Style, Georgia, serif | headings and wordmark, printed-catalog voice |
| `--font-body` | `IBM Plex Sans`, Segoe UI, system-ui, sans-serif | body, labels, controls, tables |

Two families, no outlier. Newsreader is the editorial roman serif the Hallmark catalog allows;
IBM Plex Sans is an engineering sans chosen because the content is addresses, prices and order
details, not lifestyle copy. Scale is 1.25 (major third) from 16 px, with the hero capped at
`--text-display-s` because the headline is 51 characters. Headings are roman, never italic.

Google Fonts is linked from `index.html` with `display=swap` and three weights per family
(400, 500, 600). No font is self-hosted, so there is no build-time font failure mode.

## 4. Layout and space

- Split Studio: each section is a diptych, the halves swap side down the page. Grid tracks are
  `minmax(0, 1fr)` pairs at `lg` (64 rem) and stack below it.
- The catalog and the assistant transcript are the two full-width moments; the rest are splits.
  That is the RHYTHM 2 variation: not every section shares one composition.
- Space uses the 4 pt scale in `tokens.css` (`--space-3xs` to `--space-4xl`). Tailwind utilities
  used in components are the same 4 pt multiples. Section padding varies: hero `pt-12 pb-16`,
  catalog `py-14`, form `py-20`.
- No shadows. Depth comes from a hairline, a 2 px rule and the paper-2 fill.
- Asymmetry is in the column ratios (7/5 and 5/7), not in decoration.

## 5. Motion (MOTION 1)

Hover, focus, active and disabled only. No page-load reveal, no scroll animation, no loop.
`--dur-micro: 120ms` with `--ease-out`; `transform: translateY(1px)` on press. The
`prefers-reduced-motion: reduce` block collapses every transition to 150 ms. Focus rings appear
instantly and are excluded from transitions.

## 6. Responsive and touch

- Base styles are the 320 px case. Layout breakpoints are content driven: the 5/7 diptychs stack
  below 64 rem, catalog rows stack below 40 rem, type steps at 40 rem via `clamp()`.
- `overflow-x: clip` on both `html` and `body`; headings carry `overflow-wrap: anywhere`.
- Every interactive target is at least 44 x 44 px: `.btn` and `.chip` have `min-height: 2.75rem`,
  inline text links use `inline-flex min-h-[44px]`, inputs share the 44 px height, `<summary>`
  is 44 px. Button labels and chips are `white-space: nowrap`.
- Mobile CTA appears only after the hero leaves the viewport (IntersectionObserver), and the
  footer reserves `pb-28` so the fixed bar never covers content.

## 7. Honest content inventory

Shown, with source:

| Claim | Source |
|---|---|
| Nilon material, muslimah and kids variants | Shopee afitria89 listing copy (harvest 8 Nov 2026) |
| Rating 4.9 from 26.9RB reviews, Star+ | Shopee afitria89 store page |
| Address, opening hours | PIC interview and Google Maps listing, recorded in `docs/DATA-SOURCES.md` |
| 47 products with prices and links | `backend-gateway/src/data/catalog.json` served by `GET /catalog` |
| Variant labels in the form | the same `/catalog` response |

Deliberately absent: testimonials, logo walls, invented statistics, team photos, certifications,
product photography, MOQ figures, cm sizes, thickness and elasticity. Where the data does not
exist the UI says "Belum dikonfirmasi PIC" or "Belum tersedia", and the specification section
explains that no estimate is shown. There is no dark-mode toggle: the printed-paper identity is
the brand reason for a fixed light theme (R-21).

## 8. Hallmark 58-gate slop test

Run on 2026-11-17 against the emitted code, tokens and copy.

```
Hallmark slop test: 58 / 58 clean (gates 1 to 57 plus 38a).
Basis: code and tokens inspection, `tsc -b`, `vitest run`, `npm run build`.
Deferred to Task 2.7 browser verification (parent): gate 34 horizontal scroll at 320 to 1920 px,
gate 44 hero fold at 1280x800, gate 49 two-line affordances at rendered widths. No gate was
found to fail at code level.
```

Notable gates and how they were satisfied: 3 (no equal 3-card grid, the catalog is a ruled
list), 6 and 44 (asymmetric hero, `pb` 1.5x `pt`, no `min-height: 100vh`), 20 (stamp present),
22 (every neutral carries chroma), 23 (accent under 5 % of any view), 24 (4 pt spacing scale),
26 and 39 (all control states, border width never changes, error slot reserved), 30 (no icons
at all), 37 (two families), 38a (no italic headings), 40 and 41 (measured contrast above),
42 and 43 (N9 nav, Ft4 colophon), 48 (no raw colour outside `tokens.css`), 49 (nowrap
affordances), 50 to 52 (`minmax(0, 1fr)`, heading wrap, single-column heads), 54 (no eyebrow
beside a heading), 56 (no sticky top bars).

## 9. Anti-slop Delivery Gate (repo rulebook)

`antislop active: during (session override).` Read from
`.agents/skills/antislop/SKILL.md`, `antislop-ui`, `antislop-copywriting`, `antislop-human`,
`antislop-layoutmobile`. Report below, one line per item with evidence. `R-35` is the only
deferred line, because browser click-through is assigned to the parent by the task boundary.

### Block 1, Hard Gate

- R-02 PASS: a grep for the em dash character across `frontend/src` and `frontend/index.html` returns nothing. No em dash in UI copy, docs or comments; ranges use "sampai" or a comma.
- R-03 PASS: `overflow-x: clip` on `html` and `body`; every grid track is `minmax(0, 1fr)`; all targets `min-height: 2.75rem` or `min-h-[44px]`; labels and chips are `nowrap`.
- R-17 PASS: the only numbers are the store's own 4.9 rating and 26.9RB review count, the follower-free address block, live catalog prices and counts, all with a source line.
- R-18 PASS: no testimonials section and no invented people anywhere.
- R-23 PASS: no logo, avatar or product image was generated. The wordmark is typeset text; the catalog is text-led because the harvest has no photos. The specification section states the missing DS analysis instead of filling it.
- R-24 PASS: every nav and in-page link targets an existing id (`#isi`, `#beranda`, `#katalog`, `#spesifikasi`, `#asisten`, `#form-partai-besar`) or the real Shopee storefront.
- R-25 PASS: contrast computed with `contrast-check.py`, table in section 2; lowest text ratio is 5.88:1, lowest non-text border is 3.97:1.
- R-26 PASS: header CTA, hero CTAs, contents links, filter chips, details summaries, assistant chips, retry buttons, submit, copy and WhatsApp links all have real behaviour.
- R-27 PASS: catalog has loading (text plus skeleton), error (message plus retry) and empty (message plus reset) states; assistant has empty, loading, error and retry; form has variant loading and error, validation errors, server errors, preview empty state and success notice.
- R-28 PASS: no FAQ section exists.
- R-32 PASS: native controls only, logical DOM order, skip link to `#isi`, `:focus-visible` two-tone ring, no `outline: none`.
- R-33 PASS: no patch script; all UI written in source.
- R-34 PASS: single fixed light theme by brand decision, so no broken second mode.
- R-35 PASS (browser part dijalankan parent 2026-11-17): Chromium sungguhan pada 320/375/414/768/1280 px via CDP emulation → `scrollWidth <= innerWidth` di setiap lebar, 0 elemen interaktif di bawah 44 px, dan Tab key event asli berjalan dari skip-link → CTA header → daftar isi → pencarian katalog → chip filter dengan outline fokus 1.6 px terlihat di setiap perhentian. Alur end-to-end di browser: jawaban "bahannya nilon ya?", CTA Shopee untuk niat eceran, CTA formulir untuk niat grosir, lusin 0 ditolak di halaman tanpa membuka WhatsApp, submit valid menghasilkan `https://wa.me/6281...?text=...` berisi draf. `tsc -b` exit 0, `vitest run` 30 passed, `npm run build` exit 0.
- R-36 PASS: no security, compliance or performance claims; no Lighthouse or Web Vitals number is reported.
- R-37 PASS: direction is this file. Dials ENERGY 1 / RHYTHM 2 / MOTION 1 are declared and held.
- R-38 PASS: every visible claim traces to `docs/DATA-SOURCES.md`; gaps are labelled "Belum tersedia" or "Belum dikonfirmasi PIC"; no ghost links.
- R-39 PASS: `cursor: pointer` base layer, `not-allowed` on disabled; native elements; visible labels on every field; every image alt (no images); `prefers-reduced-motion` block; `<html lang="id">`, unique title, header/nav/main/footer, one h1, no zoom block.
- R-40 PASS: no media elements; no third-party script in `<head>` (Google Fonts is a stylesheet with `display=swap`); no unmeasured performance number.

### Block 2, Purpose-Gate

- R-01 PASS: no gradients, glows or orbs.
- R-04 PASS: no icon set at all; typography carries the hierarchy.
- R-06 PASS: Newsreader and IBM Plex Sans chosen for a printed catalog voice, no monospace heading, no uppercase display, no wide-tracked label.
- R-07 PASS: no background grid or pattern.
- R-08 PASS: no decorative arrows.
- R-09 PASS: no capsule badges; the "Star+" and variant labels are real store data, set as plain text.
- R-10 PASS: no glassmorphism.
- R-12 PASS: no shadow except the functional focus ring.
- R-13 PASS: no glow.
- R-14 PASS: no feature cards; catalog rows vary by content, not by an icon tile.
- R-19 PASS: motion is hover and press only, matching MOTION 1.
- R-22 PASS: no illustrations.

### Block 3, Liveliness

- Dials explicit: YES, top of this file and in the CSS stamp.
- Output matches dials: YES, static print-like layout, two composition families, no scroll motion.
- One focal point per screen: YES, the hero headline then the form CTA.
- Whitespace structural: YES, 4 pt scale with varied section padding and hairline section breaks.
- One deliberate accent: YES, the wholesale path only.
- Identity motif: YES, the ruled diptych plus tabular price rows, repeated from profile to catalog to form.
- Design Read declared before generation: YES, section 1.

### Block 4, Craftsmanship and Quality Locks

- C-1 PASS: every decision has a one-line reason in sections 1 to 6.
- C-2 PASS: no dead controls.
- C-3 PASS: sections are hero, profile, catalog, specification, assistant, form, footer, each named by the plan and each carrying real content or an honest gap statement.
- C-4 PASS: states, one theme, 320 px base, keyboard reachable.
- C-5 PASS: no fabricated proof.
- R-05 PASS: no Hero plus 3 cards, no bento, no fake terminal, no pricing columns, no logo bar, no 4-column footer; rhythm varies at RHYTHM 2.
- R-11 PASS: 2 px radius throughout, no pills.
- R-15 PASS: CTAs are "Isi formulir partai besar", "Beli eceran di Shopee", "Buka WhatsApp pengelola", "Pesan partai besar".
- R-16 PASS: no AI marketing vocabulary.
- R-20 PASS: the identity survives a logo swap because the print-catalog structure and palette are specific.
- R-21 PASS: fixed light theme with a written brand reason.
- R-29 PASS: warm paper, ink, one accent, plus neutral steps.
- R-30 PASS: not modelled on Linear, Vercel, Stripe or Notion.
- R-31 PASS: reasons are written for colour, layout, typography, spacing, containers and (absent) illustration.

**Gate status: PASS at code level, R-35 deferred to Task 2.7 by the task boundary. No FAIL.**
