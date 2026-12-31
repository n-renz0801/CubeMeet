"""Draws the app icon, the Android layers, the splash and the favicon (needs Pillow and numpy).

Run from the repo: python scripts/build-icons.py
The mark comes from src/components/ui/logo-drawings.json, the same file the app draws its logo from. The
blue behind it and the size of the mark are those of the app icons in Figma ("Logo 2, Cleaned up").
"""

import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "images"
LOGO = json.loads((ROOT / "src/components/ui/logo-drawings.json").read_text(encoding="utf8"))
SCALE = 4  # drawn larger, then reduced, for smooth edges

# The glow of the icon: center and radius as a share of the side, then (position, color).
GLOW_X, GLOW_Y, GLOW_RADIUS = 53.6774 / 104, 33.5484 / 104, 83.871 / 104
GLOW = [(0, "#3E6CF0"), (0.55, "#1B3FB8"), (1, "#0E2680")]
# Height of the mark as a share of the icon: the large drawing, and the small one with fewer pieces.
LARGE, SMALL = 68.63 / 104, 28 / 40
CORNER = 0.225
# Android shows the middle 72 of the 108 units of a layer, so the mark looks the same size there.
ANDROID = LARGE * 72 / 108
# Android tints this layer and keeps only how solid it is: the cube is lighter than the M.
FAINT, SOLID = 0.278, 1
CUBE = ("top", "left", "right")


def rgb(color):
    return [int(color[i : i + 2], 16) for i in (1, 3, 5)]


def blend(at, stops):
    """The color of each point, where `at` says how far along the stops it lies."""
    places = [place for place, _ in stops]
    channels = zip(*(rgb(color) for _, color in stops))
    return np.stack([np.interp(at, places, channel) for channel in channels], axis=-1)


def outline(path):
    """The points of a path made of M, L, H, V, C and Z, all absolute."""
    points = []
    for command, numbers in re.findall(r"([A-Z])([^A-Z]*)", path):
        n = [float(number) for number in re.findall(r"-?\d*\.?\d+", numbers)]
        if command in "ML":
            points += zip(n[::2], n[1::2])
        elif command == "H":
            points += [(x, points[-1][1]) for x in n]
        elif command == "V":
            points += [(points[-1][0], y) for y in n]
        elif command == "C":
            for i in range(0, len(n), 6):
                p = np.array([points[-1], n[i : i + 2], n[i + 2 : i + 4], n[i + 4 : i + 6]])
                t = np.linspace(0, 1, 25)[1:, None]
                curve = (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1]
                curve += 3 * (1 - t) * t**2 * p[2] + t**3 * p[3]
                points += map(tuple, curve)
        elif command != "Z":
            raise ValueError(f"Unknown path command {command}")
    return points


def glow(size):
    y, x = np.mgrid[0:size, 0:size] / size
    distance = np.hypot(x - GLOW_X, y - GLOW_Y) / GLOW_RADIUS
    return Image.fromarray(blend(distance, GLOW).round().astype("uint8")).convert("RGBA")


def draw(size, height, drawing="full", background=None, corner=0, one_color=False):
    """`height`: height of the mark as a share of the picture. `corner`: radius of the background."""
    side = size * SCALE
    image = Image.new("RGBA", (side, side))
    if background:
        shape = Image.new("L", (side, side))
        ImageDraw.Draw(shape).rounded_rectangle([0, 0, side - 1, side - 1], side * corner, fill=255)
        image.paste(background(side), mask=shape)
    mark = LOGO[drawing]
    scale = side * height / mark["height"]
    left, top = (side - mark["width"] * scale) / 2, (side - mark["height"] * scale) / 2
    y, x = np.mgrid[0:side, 0:side]
    x, y = (x + 0.5 - left) / scale, (y + 0.5 - top) / scale
    for piece in mark["pieces"]:
        shape = Image.new("L", (side, side))
        solid = 255
        if one_color:
            solid = round(255 * (FAINT if piece["part"] in CUBE else SOLID))
            paint = Image.new("RGBA", (side, side), "white")
        else:
            start, end = np.array(piece["from"]), np.array(piece["to"])
            way = end - start
            along = ((x - start[0]) * way[0] + (y - start[1]) * way[1]) / (way @ way)
            colors = LOGO["colors"]["onBlue"][piece["part"]]
            pixels = blend(along, list(enumerate(colors))).round().astype("uint8")
            paint = Image.fromarray(pixels).convert("RGBA")
        points = [(px * scale + left, py * scale + top) for px, py in outline(piece["d"])]
        ImageDraw.Draw(shape).polygon(points, fill=solid)
        paint.putalpha(shape)
        image.alpha_composite(paint)
    return image.resize((size, size), Image.LANCZOS)


draw(1024, LARGE, background=glow).convert("RGB").save(OUT / "icon.png")
draw(512, ANDROID).save(OUT / "android-icon-foreground.png")
draw(432, ANDROID, "small", one_color=True).save(OUT / "android-icon-monochrome.png")
# In the bar at the top of an Android phone: white, and Android gives it its color.
draw(96, 0.92, "small", one_color=True).save(OUT / "notification-icon.png")
draw(512, 1).save(OUT / "splash-icon.png")
draw(48, SMALL, "small", glow, CORNER).save(OUT / "favicon.png")

# The glow sits in the middle 72 of the 108 units, and its last color runs on to the edge.
GLOW_X, GLOW_Y, GLOW_RADIUS = (18 + 72 * GLOW_X) / 108, (18 + 72 * GLOW_Y) / 108, GLOW_RADIUS * 72 / 108
glow(512).convert("RGB").save(OUT / "android-icon-background.png")
print("Icons written to", OUT)
