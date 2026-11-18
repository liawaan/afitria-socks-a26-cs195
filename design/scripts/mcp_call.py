"""Minimal MCP stdio client for the attached FigCraft app (stdlib only).

Used by design/scripts/build-board.py so the board is built inside the FigCraft window the
owner is watching, instead of a headless render.

Usage:
  python design/scripts/mcp_call.py tools                 # list tool names
  python design/scripts/mcp_call.py schema <tool>         # print one tool's input schema
  python design/scripts/mcp_call.py call <tool> <json>    # call a tool, print its result
  python design/scripts/mcp_call.py call <tool> @file.json

Environment:
  FIGCRAFT_CLI   path to figcraft-cli.exe
  FIGCRAFT_ATTACH port of the running app (default 7979)
"""
import json
import os
import pathlib
import subprocess
import sys

CLI = os.environ.get("FIGCRAFT_CLI", r"C:/Program Files/ArtCraft/FigCraft/figcraft-cli.exe")
ATTACH = os.environ.get("FIGCRAFT_ATTACH", "7979")


class Mcp:
    def __init__(self, args, timeout=180):
        self.timeout = timeout
        self.proc = subprocess.Popen(
            [CLI, *args],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            encoding="utf-8",
            bufsize=1,
        )
        self.next_id = 0

    def send(self, payload):
        self.proc.stdin.write(json.dumps(payload) + "\n")
        self.proc.stdin.flush()

    def recv(self):
        line = self.proc.stdout.readline()
        if not line:
            err = self.proc.stderr.read()[-2000:]
            raise SystemExit(f"server closed the pipe. stderr:\n{err}")
        return json.loads(line)

    def request(self, method, params=None):
        self.next_id += 1
        self.send({"jsonrpc": "2.0", "id": self.next_id, "method": method, "params": params or {}})
        while True:
            msg = self.recv()
            if msg.get("id") == self.next_id:
                if "error" in msg:
                    raise SystemExit(f"{method} failed: {json.dumps(msg['error'])[:800]}")
                return msg.get("result", {})

    def notify(self, method, params=None):
        self.send({"jsonrpc": "2.0", "method": method, "params": params or {}})

    def initialize(self):
        result = self.request(
            "initialize",
            {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "a26-cs195-board", "version": "1.0.0"},
            },
        )
        self.notify("notifications/initialized")
        return result

    def list_tools(self):
        tools, cursor = [], None
        while True:
            result = self.request("tools/list", {"cursor": cursor} if cursor else {})
            tools.extend(result.get("tools", []))
            cursor = result.get("nextCursor")
            if not cursor:
                return tools

    def call(self, name, arguments):
        result = self.request("tools/call", {"name": name, "arguments": arguments})
        if result.get("isError"):
            raise SystemExit(f"tool {name} returned an error: {json.dumps(result)[:1200]}")
        return result

    def close(self):
        try:
            self.proc.stdin.close()
            self.proc.wait(timeout=5)
        except Exception:
            self.proc.kill()


def text_of(result):
    parts = [c.get("text", "") for c in result.get("content", []) if c.get("type") == "text"]
    return "\n".join(parts)


def main(argv):
    if not argv:
        raise SystemExit(__doc__)
    mcp = Mcp(["mcp", "--attach", ATTACH])
    try:
        mcp.initialize()
        cmd = argv[0]
        if cmd == "tools":
            for tool in mcp.list_tools():
                print(tool["name"], "-", (tool.get("description") or "").split("\n")[0][:110])
        elif cmd == "schema":
            for tool in mcp.list_tools():
                if tool["name"] == argv[1] or tool["name"].endswith("__" + argv[1]):
                    print(json.dumps(tool.get("inputSchema", {}), indent=2, ensure_ascii=False))
                    return
            raise SystemExit(f"tool {argv[1]} not found")
        elif cmd == "call":
            raw = argv[2]
            if raw.startswith("@"):
                raw = pathlib.Path(raw[1:]).read_text(encoding="utf-8")
            result = mcp.call(argv[1], json.loads(raw))
            text = text_of(result)
            print(text if text else json.dumps(result, ensure_ascii=False)[:4000])
        else:
            raise SystemExit(__doc__)
    finally:
        mcp.close()


if __name__ == "__main__":
    main(sys.argv[1:])
