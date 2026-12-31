import { encode } from "uqr";

import drawings from "@/components/ui/logo-drawings.json";
import { DOWNLOAD_PAGE } from "@/lib/site";

import { Drawing, even, toned, type Fill } from "./drawing";
import { HEAVY, MEDIUM } from "./text-size";

const WHITE = "#FFFFFF";
const SOFT = "#B9C6F2";
const INK = "#0A1440";

// The dark blue behind everything, with light around `middle`.
export function nightSky(art: Drawing, middle: number, strength: number, reach: number) {
  const { width: w, height: h } = art;
  const all = { x: 0, y: 0, w, h };
  art.box(
    { ...all, r: 0 },
    toned(all, 180, even(["#0A154E", 0], ["#0B1A60", 0.45], ["#060D36", 1])),
  );
  art.glow(w / 2, 0, w * 0.75, 300, even(["#7096FF", 0, 0.2], ["#7096FF", 1, 0]));
  art.glow(
    w / 2,
    middle,
    w * 0.8,
    reach,
    even(["#3A68FF", 0, strength], ["#2C56F0", 0.48, strength * 0.42], ["#2850E6", 1, 0]),
  );
}

// A cube seen from its corner. The tiles near `light` are brighter and the rest fades away.
export function cubePattern(
  art: Drawing,
  cx: number,
  cy: number,
  edge: number,
  light: [number, number],
  reach: number,
  strength: number,
) {
  const c = (Math.cos(Math.PI / 6) * edge) / 3;
  const s = (Math.sin(Math.PI / 6) * edge) / 3;
  const h = edge / 3;
  const x0 = cx - 3 * c;
  const y0 = cy - (6 * s + 3 * h) / 2;
  const sides = [
    { from: [3 * c, 0], u: [c, s], v: [-c, s], share: 1 },
    { from: [0, 3 * s], u: [c, s], v: [0, h], share: 0.62 },
    { from: [3 * c, 6 * s], u: [c, -s], v: [0, h], share: 0.8 },
  ];
  const [gap, corner, pull] = [0.045, 0.1, 0.0448];
  for (const { from, u, v, share } of sides) {
    const at = (a: number, b: number) => [
      x0 + from[0] + a * u[0] + b * v[0],
      y0 + from[1] + a * u[1] + b * v[1],
    ];
    const q = (a: number, b: number) =>
      at(a, b)
        .map((value) => value.toFixed(1))
        .join(" ");
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        const [mx, my] = at(i + 0.5, j + 0.5);
        const away = Math.hypot(mx - light[0], my - light[1]) / reach;
        const opacity = strength * Math.exp(-away * away) * share;
        if (opacity < 0.006) continue;
        const [l, t, r, b] = [i + gap, j + gap, i + 1 - gap, j + 1 - gap];
        art.path(
          `M${q(l + corner, t)}L${q(r - corner, t)}` +
            `C${q(r - pull, t)} ${q(r, t + pull)} ${q(r, t + corner)}L${q(r, b - corner)}` +
            `C${q(r, b - pull)} ${q(r - pull, b)} ${q(r - corner, b)}L${q(l + corner, b)}` +
            `C${q(l + pull, b)} ${q(l, b - pull)} ${q(l, b - corner)}L${q(l, t + corner)}` +
            `C${q(l, t + pull)} ${q(l + pull, t)} ${q(l + corner, t)}Z`,
          {
            fill: "#7299FF",
            opacity,
            stroke: "#A6C0FF",
            strokeOpacity: opacity * 0.9,
            strokeWidth: edge / 300,
          },
        );
      }
    }
  }
}

function logo(art: Drawing, x: number, y: number, height: number) {
  const { height: full, pieces } = drawings.small;
  const scale = height / full;
  for (const { d, part, from, to } of pieces) {
    const [start, end] = drawings.colors.onBlue[part as keyof typeof drawings.colors.onBlue];
    const fill: Fill = {
      stops: even([start, 0], [end, 1]),
      line: [from[0], from[1], to[0], to[1]],
    };
    art.path(d, { fill, move: [x, y], scale });
  }
}

// Each square of the code is this wide. Four empty ones around it are needed to scan it.
const SQUARE = 4;
const AROUND = 4;

// The line at the bottom: the logo and a few words at the left, the code of the download page at the
// right. `place` is its top, the height of the logo and the size of the words.
export function scanLine(art: Drawing, [y, mark, size]: number[], side: number) {
  const { data, size: count } = encode(DOWNLOAD_PAGE, { ecc: "M", border: 0 });
  const tile = (count + 2 * AROUND) * SQUARE;
  const x = art.width - side - tile;
  const gap = size * 0.62;
  const top = y + (tile - (mark + gap + size * 0.74)) / 2;
  logo(art, side, top, mark);
  art.textFrom("CubeMeet", HEAVY, mark * 0.8, WHITE, side + mark * 1.2, top + mark * 0.02, 0, 1.2, {
    spacing: -0.02,
  });
  art.text(
    "Scan to join the next one",
    MEDIUM,
    size,
    SOFT,
    side + 1,
    top + mark + gap + size * 0.37,
  );

  const box = { x, y, w: tile, h: tile, r: tile * 0.13 };
  art.shadow(box, 10, 24, -8, "#020622", 0.5);
  art.box(box, toned(box, 160, even(["#FFFFFF", 0], ["#E6ECFF", 1])));
  let d = "";
  data.forEach((row, j) => {
    for (let i = 0; i < count; i++) {
      if (!row[i]) continue;
      const from = i;
      while (i + 1 < count && row[i + 1]) i++;
      const left = x + (AROUND + from) * SQUARE;
      const wide = (i + 1 - from) * SQUARE;
      d += `M${left} ${y + (AROUND + j) * SQUARE}h${wide}v${SQUARE}h-${wide}z`;
    }
  });
  art.path(d, { fill: INK });
}
