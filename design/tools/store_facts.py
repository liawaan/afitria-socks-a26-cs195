"""Hitung fakta toko Afitria dari panen listing Shopee (8 Nov 2026) -> design/data/store-facts.json

Satu sumber angka: afitria-capstone/data/raw/products-index.json.
Aturan: setiap angka `verified` menyebut sumbernya. Angka yang belum ada buktinya masuk
`unverified` dengan verified: false dan WAJIB bertanda * di halaman.
"""
import datetime
import json
import pathlib
import re

HARVEST = pathlib.Path("C:/Users/XMR/Documents/antigravity/afitria-capstone/data/raw/products-index.json")
OUT = pathlib.Path(__file__).resolve().parents[1] / "data" / "store-facts.json"

SOLD = re.compile(r"([\d.,]+)\s*(RB|rb|K|k)?\+?\s*terjual")
PRICE = re.compile(r"Rp\s*\|?\s*([\d.]+)")
PACK = re.compile(r"^\s*Afitria\s*-\s*(\d+)\s*Pasang", re.IGNORECASE)


def sold_of(text: str):
    found = SOLD.search(text)
    if not found:
        return None
    number = float(found.group(1).replace(".", "").replace(",", "."))
    if found.group(2):
        number *= 1000
    return int(number)


def price_of(text: str):
    found = PRICE.search(text)
    return int(found.group(1).replace(".", "")) if found else None


def parcels_of(title: str):
    found = PACK.match(title)
    return int(found.group(1)) if found else None


def thousands(value: int) -> str:
    return f"{value:,}".replace(",", ".")


def build() -> dict:
    raw = json.loads(HARVEST.read_text(encoding="utf-8"))
    rows = []
    for item in raw["items"]:
        text = item["card_text"]
        title = text.split("|")[0].strip()
        rows.append({"id": item["itemid"], "title": title, "sold": sold_of(text),
                     "price": price_of(text), "parcels": parcels_of(title)})

    with_sold = [row for row in rows if row["sold"] is not None]
    prices = [row["price"] for row in rows if row["price"] is not None]
    declared = [row["parcels"] for row in rows if row["parcels"]]
    total = sum(row["sold"] for row in with_sold)
    per_parcel = round(sum(declared) / len(declared)) if declared else 12
    top = sorted(with_sold, key=lambda row: -row["sold"])[:5]

    verified = [
        {"key": "sold_total", "label": "Unit terjual", "value": total, "display": thousands(total),
         "note": f"batas bawah: {len(with_sold)} dari {len(rows)} listing punya angka terjual; 'RB+' dibulatkan ke bawah",
         "source": "products-index.json (card_text), panen 8 Nov 2026"},
        {"key": "variants", "label": "Varian terpantau", "value": len(rows), "display": str(len(rows)),
         "note": f"etalase menampilkan {raw.get('header_count', len(rows))}",
         "source": "products-index.json count + header_count"},
        {"key": "est_parcels", "label": "Perkiraan paket terkirim", "value": total // per_parcel,
         "display": thousands(total // per_parcel),
         "note": (f"perkiraan: {thousands(total)} unit dibagi {per_parcel} pasang per paket; "
                  f"{len(declared)} dari {len(rows)} listing menyebut jumlah pasang secara eksplisit"),
         "source": "aritmetika dari sold_total dan jumlah pasang di judul listing"},
        {"key": "price_min", "label": "Harga terendah", "value": min(prices),
         "display": thousands(min(prices)), "note": "eceran, termasuk aksesoris",
         "source": "products-index.json (card_text)"},
        {"key": "price_max", "label": "Harga tertinggi", "value": max(prices),
         "display": thousands(max(prices)), "note": "eceran", "source": "products-index.json (card_text)"},
        {"key": "rating", "label": "Penilaian toko", "display": "4,9", "value": 4.9,
         "note": "dari 5", "source": "docs/kanal-digital.md section 2 (audit 8 Nov 2026)"},
        {"key": "reviews", "label": "Ulasan", "display": "26,9 rb", "value": 26900,
         "note": "dibulatkan Shopee", "source": "docs/kanal-digital.md section 2"},
        {"key": "followers", "label": "Pengikut toko", "display": "3,6 rb", "value": 3600,
         "note": "dibulatkan Shopee", "source": "docs/kanal-digital.md section 2"},
    ]

    for index, row in enumerate(top, start=1):
        verified.append({"key": f"top_{index}", "label": f"Terlaris #{index}", "value": row["sold"],
                         "display": f"{thousands(row['sold'])} terjual", "note": row["title"][:60],
                         "source": "products-index.json (card_text)"})

    unverified = [
        {"key": "since", "label": "Sejak", "display": "2016", "value": 2016, "verified": False,
         "source": "placeholder pemilik - belum diverifikasi"},
        {"key": "repeat_buyers", "label": "Pembeli yang kembali", "display": "8 dari 10", "value": 0.8,
         "verified": False, "source": "placeholder pemilik - belum diverifikasi"},
        {"key": "provinces", "label": "Provinsi tujuan", "display": "34", "value": 34, "verified": False,
         "source": "placeholder pemilik - belum diverifikasi"},
    ]

    return {
        "generated_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
        "harvest": str(HARVEST),
        "harvest_date": "2026-11-08",
        "store": {"name": "Afitria Socks", "shopee": "https://shopee.co.id/afitria89",
                  "maps": "https://maps.app.goo.gl/o4pVLV9Bo6DtWJv76",
                  "hours": "Senin-Sabtu, 08.00-16.00 WIB",
                  "address": "Jl. Raya Pd. Ungu Permai Sek. 5 No.11 Blok N6, Babelan, Bekasi 17610"},
        "verified": verified,
        "unverified": unverified,
        "showUnverified": True,
        "top": [{"id": row["id"], "title": row["title"], "sold": row["sold"], "display": thousands(row["sold"])}
                for row in top],
    }


if __name__ == "__main__":
    facts = build()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(facts, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"store-facts.json: {len(facts['verified'])} verified, "
          f"{len(facts['unverified'])} unverified, sold_total={facts['verified'][0]['display']}")
