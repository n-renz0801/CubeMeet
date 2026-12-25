"""Draws the app icon, the Android layers, the splash and the favicon (needs Pillow).

Run from the repo: python scripts/build-icons.py
The mark is the same drawing as src/components/ui/logo-mark.tsx: a 3x3 face on ink, one blue sticker.
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "assets" / "images"
INK, BLUE, WHITE = (21, 26, 36, 255), (36, 87, 245, 255), (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)
SCALE = 4  # drawn larger, then reduced, for smooth corners


def draw(size, face, background=CLEAR, tile=None, one_color=False):
    """`face`: side of the 3x3 grid as a share of the picture. `tile`: side of an ink tile behind it."""
    s = size * SCALE
    image = Image.new("RGBA", (s, s), background)
    pen = ImageDraw.Draw(image)
    if tile:
        side = s * tile
        edge = (s - side) / 2
        pen.rounded_rectangle([edge, edge, s - edge, s - edge], radius=side * 0.22, fill=INK)
    grid = s * face
    gap = grid * 0.075
    cell = (grid - 2 * gap) / 3
    start = (s - grid) / 2
    for row in range(3):
        for column in range(3):
            x, y = start + column * (cell + gap), start + row * (cell + gap)
            blue = row == 0 and column == 2
            if one_color and blue:
                continue  # a gap stands for the blue sticker where only one color is allowed
            color = BLUE if blue else WHITE
            pen.rounded_rectangle([x, y, x + cell, y + cell], radius=cell * 0.19, fill=color)
    return image.resize((size, size), Image.LANCZOS)


draw(1024, 0.6, INK).convert("RGB").save(OUT / "icon.png")
draw(512, 0.4).save(OUT / "android-icon-foreground.png")
Image.new("RGB", (512, 512), INK[:3]).save(OUT / "android-icon-background.png")
draw(432, 0.4, one_color=True).save(OUT / "android-icon-monochrome.png")
draw(512, 0.6, tile=1).save(OUT / "splash-icon.png")
draw(48, 0.6, tile=1).save(OUT / "favicon.png")
print("Icons written to", OUT)
