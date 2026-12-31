import { iconBox, lineIn, middleOf, widthOf, type Font } from "./text-size";

// The parts of a result picture as plain numbers, in points of a picture that is 1080 wide.
// `ResultPicture` draws them. Soft shadows are a few faint shapes inside each other, because real blur
// is not there on every phone.

export type Stop = { at: number; color: string; opacity?: number };
export type Fill =
  | string
  // From one point to another.
  | { stops: Stop[]; line: [number, number, number, number] };

export type Part =
  | {
      kind: "path";
      d: string;
      fill?: Fill;
      opacity?: number;
      stroke?: string;
      strokeWidth?: number;
      strokeOpacity?: number;
      round?: boolean;
      move?: [number, number];
      scale?: number;
    }
  // Light that is strongest in the middle.
  | { kind: "glow"; x: number; y: number; rx: number; ry: number; stops: Stop[] }
  | {
      kind: "text";
      text: string;
      font: Font | "icons";
      size: number;
      color: string;
      opacity?: number;
      x: number;
      y: number;
      spacing: number;
      centered?: boolean;
    }
  // The photo of a person, round. Under it are the initials.
  | { kind: "photo"; path: string; x: number; y: number; size: number };

type Align = "left" | "center" | "right";
export type Box = { x: number; y: number; w: number; h: number; r: number };

const n = (value: number) => String(Math.round(value * 100) / 100);

export function boxPath({ x, y, w, h, r: wanted }: Box): string {
  const r = Math.max(0, Math.min(wanted, w / 2, h / 2));
  const arc = (dx: number, dy: number) => `a${n(r)} ${n(r)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return (
    `M${n(x + r)} ${n(y)}H${n(x + w - r)}${arc(r, r)}V${n(y + h - r)}${arc(-r, r)}` +
    `H${n(x + r)}${arc(-r, -r)}V${n(y + r)}${arc(r, -r)}Z`
  );
}

// The thin edge at the top or the bottom of a box, `high` in the middle and nothing at the sides.
function edgePath({ x, y, w, h, r: wanted }: Box, high: number, bottom: boolean): string {
  const r = Math.min(wanted, w / 2, h / 2);
  const s = bottom ? -1 : 1;
  const from = bottom ? y + h : y;
  const [out, back] = bottom ? [0, 1] : [1, 0];
  const arc = (way: number, tx: number, ty: number) =>
    `A${n(r)} ${n(r)} 0 0 ${way} ${n(tx)} ${n(ty)}`;
  return (
    `M${n(x)} ${n(from + s * r)}${arc(out, x + r, from)}H${n(x + w - r)}` +
    `${arc(out, x + w, from + s * r)}v${n(s * high)}` +
    `${arc(back, x + w - r, from + s * high)}H${n(x + r)}` +
    `${arc(back, x, from + s * (r + high))}Z`
  );
}

// How much of a blurred edge is left at a distance from it (in blur widths).
function falloff(away: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(away / Math.SQRT2));
  const z = away / Math.SQRT2;
  const erf =
    1 -
    t *
      (0.254829592 +
        t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
      Math.exp(-z * z);
  return 0.5 * (1 - (away < 0 ? -erf : erf));
}

// The line on which the colors change, for an angle as in CSS: 180 runs down, 90 to the right.
export function toned({ x, y, w, h }: Omit<Box, "r">, angle: number, stops: Stop[]): Fill {
  const turn = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const [cx, cy] = [x + w / 2, y + h / 2];
  return { stops, line: [cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half] };
}

export function even(...colors: [color: string, at: number, opacity?: number][]): Stop[] {
  return colors.map(([color, at, opacity]) => ({ color, at, opacity }));
}

export class Drawing {
  parts: Part[] = [];
  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  path(d: string, look: Omit<Extract<Part, { kind: "path" }>, "kind" | "d">) {
    this.parts.push({ kind: "path", d, ...look });
  }

  box(box: Box, fill: Fill, opacity?: number) {
    this.path(boxPath(box), { fill, opacity });
  }

  glow(x: number, y: number, rx: number, ry: number, stops: Stop[]) {
    this.parts.push({ kind: "glow", x, y, rx, ry, stops });
  }

  // `drop`: how far down it falls. `grow`: how much larger (less than 0: smaller) than the box.
  shadow(box: Box, drop: number, blur: number, grow: number, color: string, strength: number) {
    const steps = Math.min(12, Math.max(4, Math.round(blur / 3)));
    let before = 0;
    for (let step = 0; step < steps; step++) {
      const away = 1.9 - (3.8 * step) / (steps - 1);
      const out = (away * blur) / 2 + grow;
      const total = strength * falloff(away - 1.9 / steps);
      const w = box.w + 2 * out;
      const h = box.h + 2 * out;
      if (w > 0 && h > 0) {
        this.box(
          { x: box.x - out, y: box.y - out + drop, w, h, r: Math.max(0, box.r + out) },
          color,
          (total - before) / (1 - before),
        );
        before = total;
      }
    }
  }

  edge(box: Box, high: number, color: string, opacity: number, bottom = false) {
    this.path(edgePath(box, high, bottom), { fill: color, opacity });
  }

  // `y` is the line the text stands on. `room` from `x` on is what it is centered in or ends at.
  private put(
    text: string,
    font: Font,
    size: number,
    color: string,
    x: number,
    y: number,
    room: number,
    { align = "left", spacing = 0, opacity }: TextLook,
  ) {
    const shift = spacing * size;
    this.parts.push({
      kind: "text",
      text,
      font,
      size,
      color,
      opacity,
      y,
      spacing: shift,
      centered: align === "center",
      x:
        align === "center"
          ? x + room / 2 + shift / 2
          : align === "right"
            ? x + room - widthOf(text, font, size, spacing) + shift
            : x,
    });
  }

  // A text whose capitals or digits have their middle at `middle`.
  text(
    text: string,
    font: Font,
    size: number,
    color: string,
    x: number,
    middle: number,
    room = 0,
    look: TextLook & { digits?: boolean } = {},
  ) {
    const digits = look.digits ?? /^\d/.test(text);
    this.put(text, font, size, color, x, middle + middleOf(font, size, digits), room, look);
  }

  // A text in a row that starts at `top` and is `row` times the text size high.
  textFrom(
    text: string,
    font: Font,
    size: number,
    color: string,
    x: number,
    top: number,
    room: number,
    row: number,
    look: TextLook = {},
  ) {
    this.put(text, font, size, color, x, top + lineIn(size * row, font, size), room, look);
  }

  // The picture of an event in a square.
  icon(sign: string, x: number, y: number, side: number, color: string) {
    const box = iconBox(sign);
    if (!box) return;
    const [left, bottom, right, top] = box;
    const size = (side * 1000) / Math.max(right - left, top - bottom);
    this.parts.push({
      kind: "text",
      text: sign,
      font: "icons",
      size,
      color,
      spacing: 0,
      x: x + side / 2 - (((left + right) / 2) * size) / 1000,
      y: y + side / 2 + (((bottom + top) / 2) * size) / 1000,
    });
  }

  photo(path: string, x: number, y: number, size: number) {
    this.parts.push({ kind: "photo", path, x, y, size });
  }
}

type TextLook = { align?: Align; spacing?: number; opacity?: number };
