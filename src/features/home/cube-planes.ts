// The cube of Home in space: three layers that turn one after the other, seen from a little above. A
// layer has four sides of three stickers. A side is flat, so on the screen it is a strip that is moved,
// turned and squeezed: that is all a frame has to work out. Measures are for a cube 200 high.

export const CELL = 53.34;
// The middle of the cube in its box of 197 by 200.
export const CENTER = { x: 98, y: 99.6 };
// How it stands when nobody touches it. Side 3 is the front then, side 2 the right one.
export const REST = 255;
// Seen from this far above, in degrees.
export const TILT = 12;
// Sides thinner than this are not drawn.
const EDGE_ON = 0.012;

export type Vector = [number, number, number];
// normal: where it looks. across and down: the directions of its columns and rows.
export type Plane = { normal: Vector; across: Vector; down: Vector };

export const SIDES: Plane[] = [
  { normal: [1, 0, 0], across: [0, -1, 0], down: [0, 0, -1] },
  { normal: [0, 1, 0], across: [1, 0, 0], down: [0, 0, -1] },
  { normal: [-1, 0, 0], across: [0, 1, 0], down: [0, 0, -1] },
  { normal: [0, -1, 0], across: [-1, 0, 0], down: [0, 0, -1] },
];
export const TOP: Plane = { normal: [0, 0, 1], across: [-1, 0, 0], down: [0, -1, 0] };

// A point of the plane: `out` along its normal, then columns and rows from its middle.
export type Spot = { out: number; column: number; row: number };

type Turn = { sin: number; cos: number; sinTilt: number; cosTilt: number };

function project(point: Vector, { sin, cos, sinTilt, cosTilt }: Turn): [number, number] {
  "worklet";
  return [
    point[0] * sin - point[1] * cos,
    (point[0] * cos + point[1] * sin) * sinTilt - point[2] * cosTilt,
  ];
}

export type Placed = {
  shown: boolean;
  // From the middle of the cube, in cells.
  x: number;
  y: number;
  // The directions of a column and a row on the screen, in cells.
  across: [number, number];
  down: [number, number];
  // How much it looks away from the light, 0 to 1.
  shade: number;
};

export function placed(plane: Plane, spot: Spot, degrees: number, tilted?: number): Placed {
  "worklet";
  // Not as a default value: a phone does not know the constants named there, and the app closes.
  const tilt = tilted ?? TILT;
  const angle = (degrees * Math.PI) / 180;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const sinTilt = Math.sin((tilt * Math.PI) / 180);
  const cosTilt = Math.cos((tilt * Math.PI) / 180);
  const turn = { sin, cos, sinTilt, cosTilt };
  const { normal, across, down } = plane;
  const [x, y] = project(
    [
      normal[0] * spot.out + across[0] * spot.column + down[0] * spot.row,
      normal[1] * spot.out + across[1] * spot.column + down[1] * spot.row,
      normal[2] * spot.out + across[2] * spot.column + down[2] * spot.row,
    ],
    turn,
  );
  const toYou = (normal[0] * cos + normal[1] * sin) * cosTilt + normal[2] * sinTilt;
  const away = angle - Math.PI / 4;
  return {
    shown: toYou > EDGE_ON,
    x,
    y,
    across: project(across, turn),
    down: project(down, turn),
    shade: Math.pow(normal[0] * Math.cos(away) + normal[1] * Math.sin(away), 2),
  };
}

// The same squeeze as turn, stretch, turn: every phone can do those, a slant not.
export function squeeze({ across, down }: Placed) {
  "worklet";
  const e = (across[0] + down[1]) / 2;
  const f = (across[0] - down[1]) / 2;
  const g = (across[1] + down[0]) / 2;
  const h = (across[1] - down[0]) / 2;
  const q = Math.hypot(e, h);
  const r = Math.hypot(f, g);
  const one = Math.atan2(g, f);
  const two = Math.atan2(h, e);
  return { last: (two + one) / 2, first: (two - one) / 2, scaleX: q + r, scaleY: q - r };
}

export type Hit = { side: number; layer: number; column: number };

// The sticker under a finger, `x` and `y` in cells from the middle of the cube.
export function hitTest(x: number, y: number, angles: number[]): Hit | null {
  "worklet";
  for (let layer = 0; layer < 3; layer++) {
    for (let side = 0; side < 4; side++) {
      const strip = placed(SIDES[side], { out: 1.5, column: 0, row: layer - 1 }, angles[layer]);
      if (!strip.shown) continue;
      const { across, down } = strip;
      const size = across[0] * down[1] - across[1] * down[0];
      const dx = x - strip.x;
      const dy = y - strip.y;
      const column = (down[1] * dx - down[0] * dy) / size;
      const row = (across[0] * dy - across[1] * dx) / size;
      if (Math.abs(row) <= 0.5 && Math.abs(column) <= 1.5) {
        return { side, layer, column: Math.min(2, Math.floor(column + 1.5)) };
      }
    }
  }
  return null;
}
