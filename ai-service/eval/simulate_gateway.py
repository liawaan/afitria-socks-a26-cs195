"""Simulate the backend-gateway end-to-end flow locally without modifying intent model code.

Flow per message:
  1. POST /predict-intent -> original 10-class intent + confidence
  2. Map 10 labels -> 4 gateway contract labels (inside this script only):
       ProductFAQ, Stock_Check, Shipping_Info, PaymentFAQ -> tanya_produk
       Beli_Eceran                                        -> beli_eceran
       Beli_Partai                                        -> order_grosir
       others                                             -> lainnya
  3. If mapped == tanya_produk: call POST /answer and use RAG answer.
     Otherwise: use the same template response as backend-gateway.
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import time

import httpx
from dotenv import load_dotenv

AI_SERVICE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(AI_SERVICE_DIR / ".env", override=False)

# Support both PascalCase labels from intent_labels.json and snake_case labels emitted by baseline_model.joblib.
INTENT_10_TO_4: dict[str, str] = {
    "productfaq": "tanya_produk",
    "tanya_product": "tanya_produk",
    "tanya_produk": "tanya_produk",
    "stock_check": "tanya_produk",
    "shipping_info": "tanya_produk",
    "paymentfaq": "tanya_produk",
    "payment_info": "tanya_produk",
    "beli_eceran": "beli_eceran",
    "beli_partai": "order_grosir",
    "order_grosir": "order_grosir",
}

TEMPLATE_REPLIES: dict[str, str] = {
    "beli_eceran": (
        "Pembelian eceran dilakukan langsung di toko resmi kami di Shopee (afitria89). "
        "Tautannya tersedia di bawah."
    ),
    "order_grosir": (
        "Untuk pesanan partai besar, silakan isi form kebutuhan (nama, varian, jumlah lusin). "
        "Pesan otomatis akan terbuka di WhatsApp pengelola."
    ),
    "lainnya": (
        "Pertanyaan ini di luar informasi kaos kaki Afitria Socks. Saya bisa bantu soal "
        "spesifikasi produk, tautan beli eceran di Shopee, atau form pemesanan partai besar."
    ),
}

SAMPLE_MESSAGES: list[str] = [
    "Bahan kaos kaki jempol Afitria Socks apa ya?",
    "Panjang kaos kaki muslimah polos hitam 12 pasang ukuran M berapa cm?",
    "Harga 12 pasang kaos kaki jempol muslimah polos hitam ukuran L berapa?",
    "Stok kaos kaki anak motif karakter masih ready gak min?",
    "Kalau transfer sebelum jam 14.00 WIB dikirim hari yang sama gak?",
    "Bisa bayar di tempat atau COD gak min?",
    "Mau beli kaos kaki hitam 2 pasang buat dipakai sendiri, link Shopee mana ya?",
    "Kalau ambil grosir 15 lusin buat reseller gimana caranya?",
    "Halo min selamat siang",
    "Prakiraan cuaca besok di Jakarta gimana?",
]


def map_intent_10_to_4(raw_intent: str) -> str:
    return INTENT_10_TO_4.get(raw_intent.strip().lower(), "lainnya")


def simulate_message(
    http: httpx.Client,
    base_url: str,
    api_key: str,
    message: str,
) -> dict:
    headers = {"Content-Type": "application/json", "X-API-Key": api_key}
    t_total_start = time.perf_counter()

    # Step 1: POST /predict-intent
    t_i0 = time.perf_counter()
    intent_resp = http.post(
        f"{base_url.rstrip('/')}/predict-intent",
        headers=headers,
        json={"text": message},
    )
    intent_ms = int(round((time.perf_counter() - t_i0) * 1000.0))
    intent_resp.raise_for_status()
    intent_data = intent_resp.json()
    raw_intent = str(intent_data.get("intent", "OutOfScope"))
    confidence = float(intent_data.get("confidence", 0.0))

    # Step 2: Map 10-class label -> 4 contract labels
    mapped_intent = map_intent_10_to_4(raw_intent)

    # Step 3: Route to /answer only when mapped_intent == tanya_produk
    rag_ms = 0
    rag_status = None
    grounded = None
    if mapped_intent == "tanya_produk":
        t_r0 = time.perf_counter()
        rag_resp = http.post(
            f"{base_url.rstrip('/')}/answer",
            headers=headers,
            json={"question": message},
        )
        rag_ms = int(round((time.perf_counter() - t_r0) * 1000.0))
        rag_status = rag_resp.status_code
        if rag_resp.status_code == 200:
            rag_data = rag_resp.json()
            answer = str(rag_data.get("answer") or "").strip()
            grounded = rag_data.get("grounded")
            source = "rag"
        else:
            answer = f"[fallback template — /answer HTTP {rag_resp.status_code}]"
            source = "fallback"
    else:
        answer = TEMPLATE_REPLIES[mapped_intent]
        source = "template"

    total_ms = int(round((time.perf_counter() - t_total_start) * 1000.0))
    return {
        "message": message,
        "raw_intent": raw_intent,
        "confidence": confidence,
        "mapped_intent": mapped_intent,
        "source": source,
        "rag_status": rag_status,
        "grounded": grounded,
        "answer": answer,
        "intent_ms": intent_ms,
        "rag_ms": rag_ms,
        "total_ms": total_ms,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Simulate gateway end-to-end flow (/predict-intent -> 10-to-4 map -> /answer)."
    )
    parser.add_argument("--base-url", type=str, default="http://localhost:8000")
    parser.add_argument(
        "--delay",
        type=float,
        default=1.0,
        help="Delay (s) after /answer calls to stay comfortable under free-tier RPM",
    )
    parser.add_argument(
        "--message",
        type=str,
        default=None,
        help="Optional single custom message instead of the 10 built-in examples.",
    )
    args = parser.parse_args()

    api_key = (os.getenv("AI_SERVICE_KEY") or "dev-secret-key").strip()
    messages = [args.message] if args.message else SAMPLE_MESSAGES

    print(f"Simulating gateway flow against {args.base_url} ({len(messages)} pesan)\n")
    results: list[dict] = []
    with httpx.Client(timeout=10.0) as http:
        for idx, msg in enumerate(messages, start=1):
            res = simulate_message(http, args.base_url, api_key, msg)
            results.append(res)
            extra = (
                f"rag_http={res['rag_status']} grounded={res['grounded']} "
                f"(intent={res['intent_ms']}ms + rag={res['rag_ms']}ms)"
                if res["mapped_intent"] == "tanya_produk"
                else f"template (intent={res['intent_ms']}ms)"
            )
            print(f"[{idx:02d}] Pesan       : {res['message']}")
            print(
                f"     Intent asli : {res['raw_intent']} (conf={res['confidence']:.4f}) "
                f"-> Kontrak: {res['mapped_intent']} [{extra}]"
            )
            print(f"     Latensi tot : {res['total_ms']} ms")
            print(f"     Jawaban     : {res['answer']}\n")
            if idx < len(messages) and res["mapped_intent"] == "tanya_produk" and args.delay > 0:
                time.sleep(args.delay)

    rag_calls = [r for r in results if r["mapped_intent"] == "tanya_produk"]
    rag_ok = sum(1 for r in rag_calls if r["rag_status"] == 200)
    avg_total = sum(r["total_ms"] for r in results) / len(results)
    max_total = max(r["total_ms"] for r in results)
    print("=== Ringkasan Simulasi Gateway ===")
    print(f"Total pesan   : {len(results)}")
    print(f"Masuk /answer : {len(rag_calls)} (HTTP 200: {rag_ok}/{len(rag_calls)})")
    print(f"Template      : {len(results) - len(rag_calls)}")
    print(f"Latensi total : rata-rata {avg_total:.0f} ms, maks {max_total} ms")


if __name__ == "__main__":
    main()
