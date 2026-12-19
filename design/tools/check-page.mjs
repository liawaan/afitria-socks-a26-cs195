/**
 * Kontrak isi halaman v5 — dijalankan SEBELUM gate kit.
 * node design/tools/check-page.mjs
 * Exit 0 = kontrak terpenuhi; 1 = ada yang gagal.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PAGE = path.join(ROOT, "docs/design/previews/e.html");
const FACTS = JSON.parse(fs.readFileSync(path.join(ROOT, "design/data/store-facts.json"), "utf8"));
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };

if (!fs.existsSync(PAGE)) {
  console.error(`FAIL halaman belum ada: ${PAGE}`);
  process.exit(1);
}
const html = fs.readFileSync(PAGE, "utf8");

check(!html.includes("{{"), "masih ada placeholder {{fact:…}} — jalankan inject-facts.mjs");
check((html.match(/<h1[\s>]/g) ?? []).length === 1, "harus tepat satu <h1>");
const h1 = html.match(/<h1[\s\S]*?<\/h1>/)?.[0] ?? "";
check(h1.includes(FACTS.verified[0].display), `angka utama ${FACTS.verified[0].display} tidak ada di <h1> (suntikan gagal atau teks hero berubah)`);
check(html.includes('id="catatan-angka"'), "blok catatan angka (provenance) hilang");
check(!/lorem|TODO|XXX/i.test(html), "ada teks sisa (lorem/TODO/XXX)");
check(!/linear-gradient|radial-gradient|backdrop-filter/.test(html), "ada gradient/glass — dilarang");
check(!/<img(?![^>]*\balt=)/i.test(html), "ada <img> tanpa alt");
check(!/undefined|NaN/.test(html), "ada nilai undefined/NaN (suntikan gagal)");

const unverifiedShown = FACTS.unverified.filter((fact) => html.includes(fact.display));
const markers = (html.match(/data-unverified/g) ?? []).length;
if (FACTS.showUnverified) {
  check(markers > 0, "showUnverified aktif tetapi tidak ada satu pun penanda data-unverified di halaman");
}
for (const fact of unverifiedShown) {
  check(markers > 0 && html.includes('id="catatan-angka"'),
    `angka belum terverifikasi (${fact.key} = ${fact.display}) tampil tanpa penanda * atau tanpa catatan kaki`);
}
check(html.includes('rel="noopener"'), "tautan keluar (Shopee/Maps) harus rel=noopener");
check(html.includes("shopee.co.id/afitria89"), "jalur kontak utama (chat Shopee) hilang");
check(html.includes("maps.app.goo.gl"), "tautan lokasi workshop hilang");

if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  process.exit(1);
}
console.log(`PASS check-page: ${FACTS.verified.length} fakta terverifikasi, ${markers} penanda unverified`);
