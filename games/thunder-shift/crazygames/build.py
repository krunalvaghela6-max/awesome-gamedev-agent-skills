#!/usr/bin/env python3
"""Builds the CrazyGames upload: the game plus the SDK bridge, as a zip with index.html at its root.

Usage: python3 build.py [output.zip]
"""
import pathlib
import sys
import zipfile

here = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "Thunder-Shift-CrazyGames.zip")
html = (here.parent / "index.html").read_text(encoding="utf-8")
bridge = (here / "portal.js").read_text(encoding="utf-8")


def swap(old, new):
    global html
    if html.count(old) != 1:
        sys.exit(f"Expected exactly one {old!r} in index.html, found {html.count(old)}")
    html = html.replace(old, new)


# The game starts after the SDK is ready, because saved progress may come from the player's account.
swap("<script>\n(()=>{", f'<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n'
     f"<script>\n{bridge}</script>\n<script>\nThunderPortal.ready.then(()=>{{")
swap("\n})();\n</script>\n<!--", "\n});\n</script>\n<!--")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.writestr(zipfile.ZipInfo("index.html", (2026, 1, 1, 0, 0, 0)), html, zipfile.ZIP_DEFLATED, 9)
print(f"Built {out} ({out.stat().st_size / 1e6:.1f} MB)")
