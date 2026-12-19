"""Build the v5 review board inside the running FigCraft app (MCP attach mode).

Layout is computed from the real pixel size of the captures, never typed by hand.
Steps:
  1. write design/scripts/11-mockup-v5.json from the capture sizes
  2. file.new (a fresh tab; the owner's open document is left alone)
  3. batch  — every layer, one undo step
  4. save_file + export png/pdf
Run:  python design/scripts/build-board-v5.py
"""
import json
import pathlib
import struct
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from mcp_call import Mcp, text_of  # noqa: E402

DESIGN = pathlib.Path(__file__).resolve().parents[1]
SHOTS = DESIGN / "captures" / "v5"
SCRIPT = DESIGN / "scripts" / "11-mockup-v5.json"
BOARD = DESIGN / "mockup-a26-cs195-v5.figcraft"
PNG = DESIGN / "mockup-a26-cs195-v5.png"
PDF = DESIGN / "mockup-a26-cs195-v5.pdf"
PNG_MAGIC = b"\x89PNG\x0d\x0a\x1a\x0a"
WIDTH = 1440


def png_size(path: pathlib.Path):
    head = path.open("rb").read(24)
    if head[:8] != PNG_MAGIC:
        raise SystemExit(f"{path.name} is not a PNG")
    return struct.unpack(">II", head[16:24])


def build_commands():
    desk = SHOTS / "e-1440.png"
    phone = SHOTS / "e-390.png"
    for path in (desk, phone):
        if not path.exists():
            raise SystemExit(f"missing capture: {path}")

    desk_w, desk_h = png_size(desk)
    _, phone_h = png_size(phone)
    if desk_w != WIDTH:
        raise SystemExit(f"{desk.name} is {desk_w}px wide, expected {WIDTH}")

    y_title = 0
    y_sub = 66
    y_desk = 128
    y_phone_label = y_desk + desk_h + 56
    y_phone = y_phone_label + 44

    def text(body, y, size, color, family="Inter", width=WIDTH):
        return {"command": "text.create", "params": {
            "text": body, "x": 0, "y": y, "width": width, "select": False,
            "props": {"fontFamily": family, "fontSize": size, "fill": color}}}

    return [
        {"command": "page.setBackground", "params": {"color": "#F8F5F1"}},
        text("Papan desain — Afitria Socks v5", y_title, 42, "#1F1B18", "Montserrat"),
        text("Arah popularitas toko: satu klaim di layar pertama, lalu bukti yang bisa diperiksa. "
             "Angka dari 47 listing Shopee, 8 November 2026.", y_sub, 18, "#5E5A52"),
        text(f"A · Desktop 1440 px — e-1440.png ({desk_w}×{desk_h})", y_desk - 30, 16, "#8A8378"),
        {"command": "image.place", "params": {"path": str(desk), "x": 0, "y": y_desk, "width": desk_w}},
        text(f"B · Ponsel 390 px — e-390.png (390×{phone_h})", y_phone_label, 16, "#8A8378"),
        {"command": "image.place", "params": {"path": str(phone), "x": 0, "y": y_phone, "width": 390}},
        text("Semua angka dihitung design/tools/store_facts.py dari products-index.json. "
             "Angka bertanda * belum terverifikasi.",
             y_phone + phone_h + 40, 16, "#8A8378"),
    ]


def main() -> None:
    commands = build_commands()
    SCRIPT.write_text(json.dumps(commands, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"11-mockup-v5.json: {len(commands)} commands")

    mcp = Mcp(["mcp", "--attach", "7979"])
    try:
        mcp.initialize()
        created = mcp.call("run_command", {"command": "file.new", "params": {"name": "Papan v5 — popularitas toko"}})
        print("file.new:", text_of(created)[:200])
        result = mcp.call("batch", {"label": "Papan v5", "onError": "abort", "commands": commands})
        print("batch:", text_of(result)[:400])

        # export without ids takes the selection first; clear it so the whole page is exported
        mcp.call("select", {"ids": []})
        saved = mcp.call("save_file", {"path": str(BOARD)})
        print("save_file:", text_of(saved)[:200])
        for target, fmt in ((PNG, "png"), (PDF, "pdf")):
            out = mcp.call("export", {"path": str(target), "format": fmt, "scale": 1})
            print(f"export {fmt}:", text_of(out)[:200])
    finally:
        mcp.close()

    for path in (BOARD, PNG, PDF):
        if not path.exists():
            raise SystemExit(f"missing output: {path}")
        print(f"{path.name}: {path.stat().st_size} bytes")
    width, height = png_size(PNG)
    print(f"{PNG.name}: {width}x{height} px")
    if width < 1400:
        raise SystemExit(f"board exported only {width} px wide — the selection was not cleared")


if __name__ == "__main__":
    main()
