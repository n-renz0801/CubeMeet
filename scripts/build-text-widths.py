"""Measures the letters of the result pictures, so the app can place text without drawing it first.

Run it again only when one of the fonts changes (needs `pip install fonttools pillow`):
    python scripts/build-text-widths.py
It writes src/features/cubemeets/result-image/text-widths.json. Every number is in 1/1000 of the text size.
"""

import json
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from PIL import ImageFont

ROOT = Path(__file__).resolve().parent.parent
FIGTREE = ROOT / "node_modules/@expo-google-fonts/figtree"
FONTS = {
    "RedHatDisplay_800ExtraBold": ROOT / "assets/fonts/RedHatDisplay_800ExtraBold.ttf",
    "RedHatDisplay_900Black": ROOT / "assets/fonts/RedHatDisplay_900Black.ttf",
    "Figtree_500Medium": FIGTREE / "500Medium/Figtree_500Medium.ttf",
    "Figtree_600SemiBold": FIGTREE / "600SemiBold/Figtree_600SemiBold.ttf",
    "Figtree_700Bold": FIGTREE / "700Bold/Figtree_700Bold.ttf",
}
# Latin letters with their accents, and the usual punctuation.
CODES = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026]


def tight_pairs(path):
    """Signs of a time that stand closer together than their widths say: "4." and the like."""
    font = ImageFont.truetype(str(path), 1000)
    pairs = {}
    for one in "0123456789.:":
        for other in "0123456789.:":
            less = round(font.getlength(one + other) - font.getlength(one) - font.getlength(other))
            if less:
                pairs[one + other] = less
    return pairs


def bounds(font, code):
    glyphs = font.getGlyphSet()
    pen = BoundsPen(glyphs)
    glyphs[font.getBestCmap()[code]].draw(pen)
    return pen.bounds


out = {"fonts": {}, "icons": {}}
for name, path in FONTS.items():
    font = TTFont(path)
    unit = 1000 / font["head"].unitsPerEm
    cmap = font.getBestCmap()
    widths = {}
    for code in CODES:
        if code in cmap:
            widths.setdefault(round(font["hmtx"][cmap[code]][0] * unit), []).append(chr(code))
    out["fonts"][name] = {
        "ascent": round(font["hhea"].ascent * unit),
        "descent": round(-font["hhea"].descent * unit),
        # How far the middle of a capital and of a digit is above the line the text stands on.
        "capital": round((bounds(font, ord("H"))[1] + bounds(font, ord("H"))[3]) / 2 * unit),
        "digit": round((bounds(font, ord("8"))[1] + bounds(font, ord("8"))[3]) / 2 * unit),
        "pairs": tight_pairs(path),
        # The signs of each width.
        "widths": {str(width): "".join(signs) for width, signs in sorted(widths.items())},
    }

# The box of each event icon (left, bottom, right, top), by its sign in the font. Only the signs that
# src/features/cubemeets/event-icon.tsx uses.
icons = TTFont(ROOT / "assets/fonts/cubing-icons.ttf")
unit = 1000 / icons["head"].unitsPerEm
for code in icons.getBestCmap():
    box = bounds(icons, code) if 0xF101 <= code <= 0xF115 else None
    if box:
        out["icons"][chr(code)] = [round(value * unit) for value in box]

target = ROOT / "src/features/cubemeets/result-image/text-widths.json"
target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf8", newline="\n")
print(target.stat().st_size, "bytes")
