# Anti-slop (filter kualitas UI/teks/kode)

Sumber: [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) (MIT), dipasang di repo ini lewat `npx skills add miqdadbadjuber/anti-slop`.

## Di mana aturannya

- `.agents/skills/antislop/SKILL.md` — filter inti (tier aturan, Delivery Gate, laporan PASS/FAIL wajib).
- `.agents/skills/antislop-ui/SKILL.md` — layout, warna, komponen, dekorasi, motion, performa.
- `.agents/skills/antislop-copywriting/SKILL.md` — headline, CTA, nada, statistik palsu, kebersihan markdown.
- `.agents/skills/antislop-human/SKILL.md` + `contrast-check.py` — kontras, keyboard, fokus, state, afordansi.
- `.agents/skills/antislop-layoutmobile/SKILL.md` — reflow, breakpoint, grid, overflow, target sentuh.
- `.agents/skills/antislop-code/SKILL.md` — komentar kode gaya AI: mana yang dibuang.

## Aturan wajib untuk repo ini

1. Setiap pekerjaan UI diakhiri **laporan PASS/FAIL** yang ditempel ke `docs/TEST-LOG.md` (bagian "Gerbang mutu desain"). Satu FAIL memblokir pekerjaan UI berikutnya.
2. Tanpa konten karangan: tidak ada metrik, testimoni, logo, atau rating yang tidak berasal dari `docs/DATA-SOURCES.md`.
3. Satu jalur konversi utama (form partai besar → WhatsApp). Jalur eceran (Shopee) adalah sekunder.
4. Target sentuh ≥44 px, fokus keyboard terlihat, kontras teks ≥4.5:1 (≥3:1 untuk teks besar).
5. Tanpa hex/rgb/oklch mentah di komponen — semua warna/font lewat token di `frontend/src/styles/tokens.css`.

## Catatan pemasangan

Installer menaruh skill untuk banyak agen (`.agents/skills/...`, symlink `.claude/skills`). Folder ini vendor pihak ketiga; jangan diubah manual. Pembaruan: `npx antislop-ai --update`.
