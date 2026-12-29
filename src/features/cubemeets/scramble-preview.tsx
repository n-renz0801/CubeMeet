import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";

import { colors } from "@/theme/colors";

import { PuzzlePicture } from "./puzzle-picture";

type Vec = [number, number, number];
type Sticker = { p: Vec; d: Vec; color: string };

const AXES: Record<string, Vec> = {
  R: [1, 0, 0],
  L: [-1, 0, 0],
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1],
};
// Standard cube colors (they are the picture itself here, not UI accents).
const COLORS: Record<string, string> = {
  U: "#FFFFFF",
  D: "#FACC15",
  F: "#16A34A",
  B: "#2563EB",
  R: "#DC2626",
  L: "#F97316",
};
// Where each face sits in the flat net, in faces.
const PLACES: Record<string, [number, number]> = {
  U: [1, 0],
  L: [0, 1],
  F: [1, 1],
  R: [2, 1],
  B: [3, 1],
  D: [1, 2],
};

// How far apart the stickers are, by the size of the cube: every picture ends up about as large.
const STEPS: Record<number, number> = { 2: 19, 3: 13, 4: 11, 5: 9, 6: 8, 7: 7 };

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A quarter turn clockwise, seen from the end of axis `a`.
function turn(v: Vec, a: Vec): Vec {
  const along = dot(a, v);
  return [
    a[0] * along - (a[1] * v[2] - a[2] * v[1]),
    a[1] * along - (a[2] * v[0] - a[0] * v[2]),
    a[2] * along - (a[0] * v[1] - a[1] * v[0]),
  ];
}

function sizeOf(event: string): number | null {
  if (event.startsWith("333")) return 3;
  const size = ["222", "444", "444bf", "555", "555bf", "666", "777"].includes(event);
  return size ? Number(event[0]) : null;
}

// The stickers of a solved cube with the scramble applied.
function scrambled(n: number, scramble: string): Sticker[] {
  const edge = n - 1;
  const spots = Array.from({ length: n }, (_, i) => 2 * i - edge);
  let stickers: Sticker[] = [];
  for (const face of Object.keys(COLORS)) {
    const d = AXES[face];
    const fixed = d.findIndex((value) => value !== 0);
    for (const a of spots) {
      for (const b of spots) {
        const p: Vec = [a, b, b];
        p[fixed] = d[fixed] * edge;
        p[(fixed + 1) % 3] = a;
        p[(fixed + 2) % 3] = b;
        stickers.push({ p, d, color: COLORS[face] });
      }
    }
  }
  for (const move of scramble.split(/\s+/)) {
    const match = /^([23]?)([URFDLBxyz])(w?)(['2]?)$/.exec(move);
    if (!match) continue;
    const [, prefix, face, wide, suffix] = match;
    const axis = AXES[face];
    const depth = "xyz".includes(face) ? n : wide ? Number(prefix || 2) : 1;
    const times = suffix === "2" ? 2 : suffix === "'" ? 3 : 1;
    stickers = stickers.map((sticker) => {
      if (dot(sticker.p, axis) < edge - 2 * (depth - 1)) return sticker;
      let { p, d } = sticker;
      for (let i = 0; i < times; i++) {
        p = turn(p, axis);
        d = turn(d, axis);
      }
      return { p, d, color: sticker.color };
    });
  }
  return stickers;
}

// The face a sticker is on and its column and row there.
function place(sticker: Sticker, n: number): [string, number, number] {
  const [x, y, z] = sticker.p.map((value) => (value + n - 1) / 2);
  const [dx, dy, dz] = sticker.d;
  const top = n - 1;
  if (dz === 1) return ["F", x, top - y];
  if (dz === -1) return ["B", top - x, top - y];
  if (dx === 1) return ["R", top - z, top - y];
  if (dx === -1) return ["L", z, top - y];
  if (dy === 1) return ["U", x, z];
  return ["D", x, top - z];
}

// A flat 2D picture of the cube after the scramble. Other puzzles use cubing.js.
export function ScramblePreview({
  event,
  scramble,
  centered = false,
}: {
  event: string;
  scramble?: string;
  // In the middle of a card, instead of at the left under a line of text.
  centered?: boolean;
}) {
  const n = sizeOf(event);
  if (!scramble) return null;
  if (n === null) return <PuzzlePicture event={event} scramble={scramble} />;
  const step = STEPS[n];
  // A line of 1 around every sticker, and 4 between the faces.
  const face = n * step + 1;
  const side = face + 4;
  return (
    <View
      accessible
      accessibilityLabel="Picture of the scrambled cube"
      className={centered ? "items-center" : "mt-2 items-start"}
    >
      <Svg width={4 * side - 4} height={3 * side - 4}>
        {Object.entries(PLACES).map(([name, [column, row]]) => (
          <Rect
            key={name}
            x={column * side}
            y={row * side}
            width={face}
            height={face}
            rx={3}
            fill={colors.ink}
          />
        ))}
        {scrambled(n, scramble).map((sticker, index) => {
          const [name, column, row] = place(sticker, n);
          return (
            <Rect
              key={index}
              x={PLACES[name][0] * side + column * step + 1}
              y={PLACES[name][1] * side + row * step + 1}
              width={step - 1}
              height={step - 1}
              rx={step > 10 ? 2 : 1}
              fill={sticker.color}
            />
          );
        })}
      </Svg>
    </View>
  );
}
