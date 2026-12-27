"""Makes the copies of Red Hat Display that the app uses for times (needs fontTools).

Run from the repo: python scripts/fix-time-digits.py
In the original, the "9" of the figures of one width (tabular-nums) is 6 percent wider than the other
nine, so a running timer shakes and columns of times do not line up. The copies give it the same width;
nothing else changes. The license (SIL Open Font License, no reserved name) allows this.
"""

import shutil
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules" / "@expo-google-fonts" / "red-hat-display"
OUT = ROOT / "assets" / "fonts"
DIGITS = "zero one two three four five six seven eight nine".split()

for weight in ("800ExtraBold", "900Black"):
    font = TTFont(SOURCE / weight / f"RedHatDisplay_{weight}.ttf")
    widths = font["hmtx"]
    target = widths["eight.tf"][0]
    for digit in DIGITS:
        name = digit + ".tf"
        width, left = widths[name]
        if width == target:
            continue
        # Take the difference off both sides, so the figure stays in the middle of its place.
        shift = round((target - width) / 2)
        glyph = font["glyf"][name]
        if glyph.isComposite():
            for part in glyph.components:
                part.x += shift
        else:
            glyph.coordinates.translate((shift, 0))
        glyph.recalcBounds(font["glyf"])
        widths[name] = (target, left + shift)
        print(f"{weight}: {name} {width} -> {target}")
    font.save(OUT / f"RedHatDisplay_{weight}.ttf")

shutil.copyfile(SOURCE / "LICENSE_FONT", OUT / "RedHatDisplay-LICENSE.txt")
