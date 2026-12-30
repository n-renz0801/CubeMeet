import { CUBE_STEP, CUBE_STICKER, type CubeSide } from "./drawings";
import { ease, part } from "./motion";

// How the cube becomes the logo, from the approved preview, around its middle in a box of 280. The white
// stickers of each side grow together into an arm, the right arm lets the left hand through, and the two
// white ones at the back rise as heads.

// The time of the whole move, in seconds.
export const MORPH = {
  // The upper layer turns, then the right one.
  upper: [0.68, 1.38] as const,
  right: [1.4, 2.12] as const,
  // From here on the cube stands still, and a wave runs over its white stickers.
  solved: 2.06,
  wave: 2.04,
  // The cube, about to become the logo.
  cube: 2.54,
  arms: [2.54, 3.02] as const,
  heads: [2.68, 3.32] as const,
  plastic: [2.72, 3.26] as const,
  reach: [2.8, 3.46] as const,
  clasp: 3.42,
  // The logo in its shape; until `end` the clasp only settles.
  logo: 3.46,
  end: 4.36,
};
// The logo is this wide in the box of 280, and its middle stands a little higher than that of the cube.
export const LOGO_WIDTH = 170.5;
export const LOGO_UP = 2.4;
export const BOX = 280;

export type Point = [number, number];

const THIRD = 1 / 3;
const GAP = 0.024;
const HALF = 86.6;
// The middle line, where the two arms meet.
const JOIN_TOP = 2.4;
const JOIN_BOTTOM = 100 * (THIRD - GAP);
const ALONG: Point = [0.86603, -0.5];
const REACH = 0.24;
// The corners of an arm: shoulder, elbow, foot.
const SHOULDER = 9;
const ELBOW = 8;
const FOOT = 7;
const HAND = 11;
const FREE = 4.6;

const n2 = (value: number) => {
  "worklet";
  return Math.round(value * 100) / 100;
};
const at = (point: Point) => {
  "worklet";
  return n2(point[0]) + " " + n2(point[1]);
};
const along = (point: Point, way: Point, length: number): Point => {
  "worklet";
  return [point[0] + way[0] * length, point[1] + way[1] * length];
};
const mix = (from: number, to: number, share: number) => {
  "worklet";
  return from + (to - from) * share;
};

// A place on the left or the right side, 0 to 1 from its left and its upper edge.
function onLeft(x: number, y: number): Point {
  "worklet";
  return [(x - 1) * HALF, (y - 0.5 + 0.5 * x) * 100];
}
function onRight(x: number, y: number): Point {
  "worklet";
  return [x * HALF, (y - 0.5 * x) * 100];
}

// A shape with round corners.
export function rounded(points: Point[], radii: number[]): string {
  "worklet";
  const count = points.length;
  let d = "";
  for (let index = 0; index < count; index++) {
    const before = points[(index + count - 1) % count];
    const corner = points[index];
    const after = points[(index + 1) % count];
    const one: Point = [before[0] - corner[0], before[1] - corner[1]];
    const two: Point = [after[0] - corner[0], after[1] - corner[1]];
    const lengthOne = Math.hypot(one[0], one[1]);
    const lengthTwo = Math.hypot(two[0], two[1]);
    const cos = (one[0] * two[0] + one[1] * two[1]) / (lengthOne * lengthTwo);
    const tan = Math.tan(Math.acos(Math.max(-1, Math.min(1, cos))) / 2);
    const cut = Math.min(radii[index] / tan, 0.499 * lengthOne, 0.499 * lengthTwo);
    const radius = n2(cut * tan);
    const sweep = one[0] * two[1] - one[1] * two[0] < 0 ? 1 : 0;
    d +=
      (index === 0 ? "M" : "L") +
      at(along(corner, one, cut / lengthOne)) +
      `A${radius} ${radius} 0 0 ${sweep} ` +
      at(along(corner, two, cut / lengthTwo));
  }
  return d + "Z";
}

// One round corner on the way; `most` is how much of a side it may take.
function corner(before: Point, point: Point, after: Point, radius: number, most: number): string {
  "worklet";
  const lengthOne = Math.hypot(before[0] - point[0], before[1] - point[1]);
  const lengthTwo = Math.hypot(after[0] - point[0], after[1] - point[1]);
  const one: Point = [(before[0] - point[0]) / lengthOne, (before[1] - point[1]) / lengthOne];
  const two: Point = [(after[0] - point[0]) / lengthTwo, (after[1] - point[1]) / lengthTwo];
  const half = Math.acos(one[0] * two[0] + one[1] * two[1]) / 2;
  const cut = Math.min(radius / Math.tan(half), lengthOne * most, lengthTwo * most);
  const real = n2(cut * Math.tan(half));
  const sweep = one[0] * two[1] - one[1] * two[0] < 0 ? 1 : 0;
  return `L${at(along(point, one, cut))}A${real} ${real} 0 0 ${sweep} ${at(along(point, two, cut))}`;
}

const middleY = (y: number, radius: number) => {
  "worklet";
  return n2(y - 0.1547 * radius);
};
const beside = (y: number, radius: number): Point => {
  "worklet";
  return [0.5 * radius, y - 0.2887 * radius];
};

// An arm that has not reached the other side: `top` is how high the leg has grown, `width` how far the
// arm goes.
function shortArm(left: boolean, top: number, width: number): string {
  "worklet";
  const spot = (x: number, y: number) => {
    "worklet";
    return left ? onLeft(x, y) : onRight(1 - x, y);
  };
  const inner = THIRD - GAP;
  const shoulder = mix(11, SHOULDER, part(top, 0.5, GAP));
  if (width <= inner + 0.001) {
    return rounded(
      [spot(GAP, top), spot(inner, top), spot(inner, 1 - GAP), spot(GAP, 1 - GAP)],
      [shoulder, 11, FOOT, FOOT],
    );
  }
  return rounded(
    [
      spot(GAP, top),
      spot(width, top),
      spot(width, inner),
      spot(inner, inner),
      spot(inner, 1 - GAP),
      spot(GAP, 1 - GAP),
    ],
    [shoulder, 11, 11, ELBOW * part(width, inner, THIRD + 0.12), FOOT, FOOT],
  );
}

// The left arm in the end, up to the middle line.
function leftArm(): string {
  "worklet";
  const top: Point = [0, JOIN_TOP];
  const bottom: Point = [0, JOIN_BOTTOM];
  const one = onLeft(GAP, GAP);
  const two = onLeft(GAP, 1 - GAP);
  const three = onLeft(THIRD - GAP, 1 - GAP);
  const four = onLeft(THIRD - GAP, THIRD - GAP);
  const topBeside = beside(JOIN_TOP, 4);
  const bottomBeside = beside(JOIN_BOTTOM, 5);
  return (
    `M0.35 ${middleY(JOIN_TOP, 4)}L0 ${middleY(JOIN_TOP, 4)}A4 4 0 0 1 ${at([-topBeside[0], topBeside[1]])}` +
    corner(top, one, two, SHOULDER, 0.5) +
    corner(one, two, three, FOOT, 0.5) +
    corner(two, three, four, FOOT, 0.5) +
    corner(three, four, bottom, ELBOW, 0.5) +
    `L${at([-bottomBeside[0], bottomBeside[1]])}A5 5 0 0 0 0 ${middleY(JOIN_BOTTOM, 5)}` +
    `L0.35 ${middleY(JOIN_BOTTOM, 5)}Z`
  );
}

// The left hand on the right side.
function leftHand(reach: number, round: number): string {
  "worklet";
  const upper = onRight(reach, GAP);
  const lower = onRight(reach, THIRD - GAP);
  return (
    `M0 ${middleY(JOIN_TOP, 4)}A4 4 0 0 0 ${at(beside(JOIN_TOP, 4))}` +
    corner([0, JOIN_TOP], upper, lower, round, 1) +
    corner(upper, lower, [0, JOIN_BOTTOM], round, 1) +
    `L${at(beside(JOIN_BOTTOM, 5))}A5 5 0 0 1 0 ${middleY(JOIN_BOTTOM, 5)}Z`
  );
}

// The right arm around the left hand.
function rightArm(reach: number, round: number): string {
  "worklet";
  const upper = onRight(reach, GAP);
  const lower = onRight(reach, THIRD - GAP);
  const high: Point = [upper[0] - round, upper[1] + 1.73205 * round];
  const low: Point = [lower[0] - round, lower[1] - 0.57735 * round];
  const tip = 2.4;
  const wide = round + FREE;
  const meet = (y: number, way: Point, middle: Point) => {
    "worklet";
    const start: Point = [way[0] * tip, y + way[1] * tip];
    const x = start[0] - middle[0];
    const z = start[1] - middle[1];
    const dot = x * ALONG[0] + z * ALONG[1];
    const rest = dot * dot - (x * x + z * z - (wide + tip) * (wide + tip));
    const length = -dot + Math.sqrt(Math.max(0, rest));
    const end = along(start, ALONG, length);
    return {
      line: along([0, y], ALONG, length),
      arc: [
        middle[0] + ((end[0] - middle[0]) * wide) / (wide + tip),
        middle[1] + ((end[1] - middle[1]) * wide) / (wide + tip),
      ] as Point,
    };
  };
  const top = meet(JOIN_TOP, [0.5, 0.86603], high);
  const bottom = meet(JOIN_BOTTOM, [-0.5, -0.86603], low);
  const one = onRight(1 - GAP, GAP);
  const two = onRight(1 - GAP, 1 - GAP);
  const three = onRight(1 - THIRD + GAP, 1 - GAP);
  const four = onRight(1 - THIRD + GAP, THIRD - GAP);
  return (
    "M" +
    at(top.line) +
    corner([0, JOIN_TOP], one, two, SHOULDER, 0.5) +
    corner(one, two, three, FOOT, 0.5) +
    corner(two, three, four, FOOT, 0.5) +
    corner(three, four, [0, JOIN_BOTTOM], ELBOW, 0.5) +
    `L${at(bottom.line)}A${tip} ${tip} 0 0 1 ${at(bottom.arc)}` +
    `A${n2(wide)} ${n2(wide)} 0 0 0 ${at([low[0] + wide, low[1]])}` +
    `L${at([high[0] + wide, high[1]])}A${n2(wide)} ${n2(wide)} 0 0 0 ${at(top.arc)}` +
    `A${tip} ${tip} 0 0 1 ${at(top.line)}Z`
  );
}

// How far the legs have grown up and the arms have reached.
export function armsAt(time: number) {
  "worklet";
  const { arms, reach, clasp } = MORPH;
  return {
    top: mix(0.776, GAP, ease.fade(part(time, arms[0], arms[1]))),
    left: mix(THIRD - GAP, 1 + REACH, ease.fade(part(time, reach[0] + 0.02, reach[1]))),
    right: mix(THIRD - GAP, 0.93, ease.fade(part(time, reach[0], clasp - 0.02))),
  };
}

// The arms: the left one, its hand on the other side, and the right one.
export function armShapes(time: number): { left: string; hand: string; right: string } {
  "worklet";
  const { top, left, right } = armsAt(time);
  const past = left - 1;
  if (past <= 0.045) {
    return {
      left: shortArm(true, top, Math.min(left, 1)),
      hand: "M0 0Z",
      right: shortArm(false, top, right),
    };
  }
  const round = Math.min(HAND, 57.7 * past);
  return { left: leftArm(), hand: leftHand(past, round), right: rightArm(past, round) };
}

// A white sticker of the sides is covered by its arm. `step`: columns from the outer edge, `row`: from
// the bottom.
export function isCovered(time: number, left: boolean, step: number, row: number): boolean {
  "worklet";
  const arms = armsAt(time);
  if (step === 0) return arms.top <= (2 - row) / 3 + 0.015;
  const width = left ? arms.left : arms.right;
  return width >= (step + 1) / 3 - 0.02 || (step === 2 && arms.left > 1.08);
}

// The jerk through the logo when the hands meet.
export function jolt(time: number, start: number, size: number): number {
  "worklet";
  const since = time - start;
  if (since <= 0 || since > 0.92) return 0;
  return (
    size *
    Math.sin(1.75 * since * Math.PI * 2) *
    Math.exp(-2.5 * since) *
    (1 - ease.fade(part(since, 0.55, 0.92)))
  );
}

// The two at the back, from a sticker to a head.
export function headShape(time: number, side: "left" | "right", calm: boolean): string {
  "worklet";
  const [from, to] = MORPH.heads;
  const grown = ease.fade(part(time, from, from + 0.42));
  const risen = ease.fade(part(time, from, to));
  const way = side === "left" ? -1 : 1;
  const press = calm
    ? 0
    : 0.6 * Math.pow(Math.sin(part(time, MORPH.clasp - 0.2, MORPH.clasp + 0.75) * Math.PI), 2);
  const x = way * (9 * risen - 2 * press);
  const y =
    -5.5 * risen -
    3.6 * Math.pow(Math.sin(risen * Math.PI), 2) +
    (calm ? 0 : 0.8 * jolt(time, MORPH.clasp + 0.11, 2)) +
    0.9 * press;
  const middle: Point = [way * HALF * (2 / 3) + x, -50 + y];
  // The sticker, a little further inside its cell when it is a head.
  const keep = mix(0.846, 0.8407, grown);
  const wide = HALF * THIRD * keep;
  const high = 50 * THIRD * keep;
  const points: Point[] = [
    [middle[0] - wide, middle[1]],
    [middle[0], middle[1] - high],
    [middle[0] + wide, middle[1]],
    [middle[0], middle[1] + high],
  ];
  const radius = mix(5.8, 9, grown);
  return rounded(points, [radius, radius, radius, radius]);
}

// ---- The stickers of the cube ----

export type Vector = [number, number, number];
export type Sticker = { normal: Vector; middle: Vector; white: boolean };

export const NORMALS: Vector[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const ONE = [-1, 0, 1];

// The solved cube: its white stickers are the two arms, one on each side, and the two heads.
function isWhite([nx, ny, nz]: Vector, [x, y, z]: Vector): boolean {
  if (nz > 0) return (x === -1 && y === 1) || (x === 1 && y === -1);
  return (ny > 0 && (z === 1 || x === -1)) || (nx > 0 && (z === 1 || y === -1));
}

export const SOLVED: Sticker[] = NORMALS.flatMap((normal) => {
  const own = normal.findIndex((part) => part !== 0);
  const [a, b] = [0, 1, 2].filter((axis) => axis !== own);
  return ONE.flatMap((one) =>
    ONE.map((two): Sticker => {
      const middle: Vector = [0, 0, 0];
      middle[own] = 1.5 * normal[own];
      middle[a] = one;
      middle[b] = two;
      return { normal, middle, white: isWhite(normal, middle) };
    }),
  );
});

export type Axis = "x" | "z";
export function turned([x, y, z]: Vector, axis: Axis, angle: number): Vector {
  "worklet";
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return axis === "x"
    ? [x, y * cos - z * sin, y * sin + z * cos]
    : [x * cos - y * sin, x * sin + y * cos, z];
}
// On the screen, for a point in thirds of the cube around its middle.
export function seen([x, y, z]: Vector): Point {
  "worklet";
  return [((x - y) / 3) * HALF, ((x + y) / 6 - z / 3) * 100];
}

// A side of the layer that turns: nothing of it is seen while it looks away.
export type Face = { shown: boolean; plastic: string; sticker: string; tint: number };
export const NO_SHAPE = "M0 0Z";
// Half a sticker, in cells.
const STICKER_HALF = 0.423;

// The corners on the screen of such a side and, around their own middle, those of each of its stickers.
// `normal`: where it looks at the end of the turn, `angle`: what is left of it.
export function cornersOf(axis: Axis, normal: Vector, angle: number) {
  "worklet";
  const own = normal[0] !== 0 ? 0 : normal[1] !== 0 ? 1 : 2;
  const layer = axis === "x" ? 0 : 2;
  const a = own === 0 ? 1 : 0;
  const b = own === 2 ? 1 : 2;
  const plastic: Point[] = [];
  const sticker: Point[] = [];
  for (const [one, two] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const corner: Vector = [0, 0, 0];
    corner[own] = 1.5 * normal[own];
    corner[a] = 1.5 * one;
    corner[b] = 1.5 * two;
    // Only the outer third turns.
    if (own !== layer) corner[layer] = Math.max(0.5, corner[layer]);
    plastic.push(seen(turned(corner, axis, angle)));
    const small: Vector = [0, 0, 0];
    small[a] = STICKER_HALF * one;
    small[b] = STICKER_HALF * two;
    sticker.push(seen(turned(small, axis, angle)));
  }
  return { plastic, sticker };
}

export function faceAt(axis: Axis, normal: Vector, angle: number, tint: number): Face {
  "worklet";
  const [x, y, z] = turned(normal, axis, angle);
  if (x + y + z <= 0.03) return { shown: false, plastic: NO_SHAPE, sticker: NO_SHAPE, tint: 0 };
  const { plastic, sticker } = cornersOf(axis, normal, angle);
  return {
    shown: true,
    plastic: rounded(plastic, [6, 6, 6, 6]),
    sticker: rounded(sticker, [5.8, 5.8, 5.8, 5.8]),
    tint,
  };
}

// Which side of the drawing a direction is, when it is one that can be seen.
export function sideOf([x, y, z]: Vector): CubeSide | null {
  if (z > 0.9) return "top";
  if (y > 0.9) return "left";
  if (x > 0.9) return "right";
  return null;
}

// The way from the first sticker of a side to the one at this place.
export function offsetOf(side: CubeSide, [x, y, z]: Vector): Point {
  const [column, row] =
    side === "top" ? [y + 1, x + 1] : side === "left" ? [x + 1, z + 1] : [y + 1, z + 1];
  const step = CUBE_STEP[side];
  return [step.column[0] * column + step.row[0] * row, step.column[1] * column + step.row[1] * row];
}

export function middleOf(side: CubeSide): Point {
  const { from, to } = CUBE_STICKER[side];
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
}

// When the wave reaches a white sticker, 0 to 1: from the outer foot of the left arm to that of the
// right one.
export function waveAt({ normal, middle: [x, y, z] }: Sticker): number {
  if (normal[2] > 0) return x < 0 ? 0.24 : 0.76;
  if (normal[1] > 0) return x === -1 ? (1.12 * (z + 1)) / 9 : (x + 3) / 9;
  return y === -1 ? 1 - (1.12 * (z + 1)) / 9 : (1 - y + 5) / 9;
}
export function lifted(time: number, place: number): number {
  "worklet";
  const share = (time - MORPH.wave - place * 0.3) / 0.2;
  return share <= 0 || share >= 1 ? 0 : Math.pow(Math.sin(share * Math.PI), 2);
}
