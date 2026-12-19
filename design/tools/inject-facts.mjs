/**
 * Suntik design/data/store-facts.json ke template → docs/design/previews/e.html
 * node design/tools/inject-facts.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const facts = JSON.parse(fs.readFileSync(path.join(ROOT, "design/data/store-facts.json"), "utf8"));
const template = fs.readFileSync(path.join(ROOT, "docs/design/previews/_src/e.template.html"), "utf8");

const flat = new Map();
for (const fact of [...facts.verified, ...facts.unverified]) flat.set(fact.key, fact);

const valueOf = (key) => {
  const fact = flat.get(key);
  if (!fact) throw new Error(`fakta tidak dikenal: ${key}`);
  if (!fact.verified && !facts.showUnverified) return "—";
  return fact.display;
};

// {{fact:key}} → nilai; {{fact:key|*}} → nilai + penanda belum terverifikasi
const out = template.replace(/\{\{fact:([a-z0-9_]+)(\|(\*))?\}\}/g, (_all, key, _mark, star) => {
  const fact = flat.get(key);
  if (!fact) throw new Error(`fakta tidak dikenal: ${key}`);
  const value = valueOf(key);
  return star && !fact.verified ? `${value}<sup class="fact--unverified" data-unverified>*</sup>` : value;
});

const leftover = out.match(/\{\{[^}]+\}\}/g);
if (leftover) throw new Error(`placeholder tersisa: ${leftover.join(", ")}`);

// Nomor WhatsApp pengelola sengaja TIDAK disuntik: aturan capstone melarang nomor itu masuk repo.
// Halaman mengarahkan ke chat Shopee + halaman Facebook; nomor diberikan lewat sana.
fs.writeFileSync(path.join(ROOT, "docs/design/previews/e.html"), out, "utf8");
console.log(`e.html: ${out.length} byte, ${facts.verified.length} fakta terverifikasi`);
