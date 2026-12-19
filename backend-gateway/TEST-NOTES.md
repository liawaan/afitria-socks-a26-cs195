# Catatan Pengujian Backend Gateway (`backend-gateway/`)

Diperbarui: **17 Desember 2026** (Pasca-audit Full-Stack `fix/fs-audit-final`, OpenAPI `v1.1.0`).

## Ringkasan Suite Pengujian (11 File, 91 Tes)
| File Test | Fokus Pengujian |
|---|---|
| `tests/catalog.test.ts` | 49 item khusus kaos kaki dari `data/products.csv`, 0 nama korup, 0 Hanger/Plastik/Manset, 5 varian grosir |
| `tests/stats.test.ts` | Kesamaan `store-facts.json` dengan `design/data/`, 0 path lokal, 0 Hanger, 12 metrik terverifikasi tanpa placeholder unverified |
| `tests/health-catalog.test.ts` | `/health` (`1.1.0`), `/catalog`, `/recommendations` (12 produk + 3 insight), 404, `400 INVALID_JSON`, `413 PAYLOAD_TOO_LARGE` |
| `tests/whatsapp.test.ts` | `orderRef`, `scoreWholesaleLead` (`Panas`/`Hangat`/`Dingin`), `isValidWhatsAppNumber` (tolak placeholder `6281XXXXXXXXX`), sanitasi newline `buildLeadMessage`, `buildWhatsAppUrl` |
| `tests/leads.test.ts` | 201 + `leadScore`, 5 varian, tolak `consent: false`/kosong & newline injection (400), tolak `WA_NUMBER` placeholder/kosong (502) |
| `tests/security.test.ts` | Header keamanan, rate-limit 429 + `Retry-After`, masking nomor telepon/kurung/NIK 16 digit/email **sebelum diteruskan ke AI**, prompt injection (zero-width & parafrase), `clarify`/`handoff` adaptif |
| `tests/aiClient.test.ts` | Multi-intent (`tanya_produk` sebagai intent kedua tetap panggil `/answer`), `source=template` jujur, flag `handoff`/`clarify` AE, preservasi intent saat `/answer` gagal, keterjangkauan seluruh topik `knowledge.json` di mode fallback |
| `tests/assistant.test.ts` | Routing 4 intent + 10 out-of-domain, `degraded`, multi-intent, `handoff` (`complain_return`, knowledge gap) & `clarify` |
| `tests/db.test.ts` | Migrasi idempoten & CRUD `leads` + `assistant_logs` |
| `tests/persistence.test.ts` | Persistensi `lead_score`, `lead_tier`, `consent_at`, audit log, dan ketahanan tetap 201 saat DB gagal ditulis (lintas-OS) |
| `tests/openapi.test.ts` | Kesamaan `openapi.json` ↔ `src/data/openapi.json` v1.1.0 (6 path) & Swagger UI `/api/v1/docs/` |

## Perintah Verifikasi
```bash
cd backend-gateway
npm run data:sync  # regenerasi catalog.json, store-facts.json, recommendations.json, & src/data/openapi.json
npm test           # vitest run: 11 file, 91 tes lulus
npm run build      # tsc -p tsconfig.json
```
