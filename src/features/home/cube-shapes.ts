// The cube of Home, taken from Figma ("Final 2 Home", drawn 197 by 200). One piece and one sticker per
// side: the others are the same shape, moved by STEP. Colors that exist only in this drawing live here.

export const CUBE_BOX = { width: 197, height: 200 };

export type Side = "top" | "right" | "front";

// How far the next column and the next row lie. On the top a row comes closer to you.
export const STEP: Record<Side, { column: [number, number]; row: [number, number] }> = {
  top: { column: [51.52, 2.87], row: [-13.81, 10.71] },
  right: { column: [13.81, -10.71], row: [0, 52.17] },
  front: { column: [51.52, 2.87], row: [0, 52.17] },
};

// The dark plastic behind the pieces: the whole cube, then one bar per row on each side.
export const BODY = {
  d: "M1.46 36.48C1.46 35.75 1.62 35.02 1.94 34.37C2.26 33.71 2.73 33.13 3.31 32.68L40.84 3.56C41.75 2.85 42.89 2.5 44.05 2.56L190.01 10.69C191.24 10.76 192.39 11.3 193.23 12.19C194.07 13.08 194.54 14.26 194.54 15.49V162.8C194.54 163.53 194.38 164.26 194.06 164.91C193.74 165.57 193.27 166.15 192.69 166.6L155.16 195.72C154.25 196.43 153.11 196.78 151.95 196.72L5.99 188.59C4.76 188.52 3.61 187.99 2.77 187.09C1.93 186.2 1.46 185.02 1.46 183.79V36.48Z",
  fill: "#040928",
};
export const BAR: Record<Side, { d: string; fill: string }> = {
  top: {
    d: "M41.15 2.52C42.06 1.81 43.2 1.46 44.35 1.52L181.2 9.15C182.18 9.2 183.11 9.56 183.88 10.16C184.65 10.76 185.22 11.58 185.51 12.51C185.81 13.44 185.8 14.44 185.51 15.38C185.22 16.31 184.65 17.13 183.88 17.73L154.85 40.25C153.94 40.96 152.8 41.31 151.65 41.25L14.8 33.63C13.82 33.58 12.88 33.23 12.11 32.63C11.34 32.02 10.77 31.2 10.47 30.27C10.18 29.33 10.18 28.33 10.48 27.4C10.77 26.46 11.35 25.64 12.12 25.04L41.15 2.52Z",
    fill: "#0A1B5C",
  },
  right: {
    d: "M154.98 43.27C154.98 42.54 155.15 41.82 155.47 41.16C155.79 40.5 156.26 39.93 156.84 39.48L187.82 15.43C188.53 14.88 189.38 14.53 190.28 14.44C191.17 14.35 192.07 14.51 192.88 14.91C193.69 15.3 194.37 15.92 194.85 16.68C195.32 17.45 195.57 18.33 195.57 19.23V60.29C195.57 61.02 195.4 61.74 195.08 62.4C194.76 63.06 194.29 63.63 193.71 64.08L162.73 88.12C162.02 88.67 161.17 89.01 160.28 89.11C159.38 89.2 158.48 89.04 157.67 88.65C156.86 88.25 156.18 87.64 155.71 86.87C155.23 86.11 154.98 85.23 154.98 84.33V43.27Z",
    fill: "#040927",
  },
  front: {
    d: "M1.57 37.79C1.57 37.14 1.7 36.49 1.96 35.89C2.22 35.3 2.6 34.76 3.07 34.31C3.54 33.86 4.1 33.51 4.72 33.29C5.33 33.06 5.98 32.96 6.63 33L148.49 40.9C149.71 40.97 150.87 41.5 151.71 42.39C152.55 43.28 153.02 44.46 153.02 45.69V89.29C153.02 89.94 152.89 90.59 152.63 91.19C152.37 91.78 151.99 92.32 151.52 92.77C151.05 93.22 150.49 93.57 149.88 93.79C149.26 94.02 148.61 94.12 147.96 94.08L6.1 86.18C4.88 86.11 3.73 85.58 2.88 84.69C2.04 83.8 1.57 82.62 1.57 81.39V37.79Z",
    fill: "#050B2D",
  },
};

export type Shade = { from: [number, number]; to: [number, number] };

// The first piece of each side (back left on the top), with its light.
export const PIECE: Record<Side, { d: string; shade: Shade; colors: [string, string] }> = {
  top: {
    d: "M48.31 1.49L85.86 3.58C89.5 3.78 91.67 4.56 90.69 5.32L80.63 13.12C79.65 13.88 75.91 14.33 72.26 14.13L34.71 12.04C31.07 11.83 28.91 11.06 29.89 10.3L39.95 2.49C40.92 1.73 44.67 1.28 48.31 1.49Z",
    shade: { from: [46.79, 1.4], to: [48.17, 16.55] },
    colors: ["#2E50B8", "#1A368E"],
  },
  right: {
    d: "M156.44 40.7L166.5 32.89C167.48 32.13 168.27 34.51 168.27 38.2V76.23C168.27 79.91 167.48 83.52 166.5 84.28L156.44 92.08C155.46 92.84 154.67 90.46 154.67 86.78V48.75C154.67 45.06 155.46 41.46 156.44 40.7Z",
    shade: { from: [156.03, 41.02], to: [176.78, 46.47] },
    colors: ["#0D1D60", "#07113F"],
  },
  front: {
    d: "M7 33.93L44.55 36.02C48.2 36.22 51.15 39.38 51.15 43.07V81.09C51.15 84.78 48.2 87.61 44.55 87.41L7 85.32C3.36 85.11 0.41 81.96 0.41 78.27V40.24C0.41 36.55 3.36 33.73 7 33.93Z",
    shade: { from: [5.48, 33.84], to: [46, 87.55] },
    colors: ["#102470", "#09154A"],
  },
};

// The first sticker of each side. `edge` is the shine along it, `center` its middle, and `flat` turns
// something drawn flat (44 wide, its middle at 0,0) onto that side.
export const STICKER: Record<
  Side,
  {
    d: string;
    shade: Shade;
    edge: { d: string; width: number; shade: Shade };
    center: [number, number];
    flat: [number, number, number, number];
  }
> = {
  top: {
    d: "M53.92 2.6L78.33 3.96C83.62 4.25 86.77 5.38 85.35 6.48L78.81 11.56C77.39 12.66 71.95 13.31 66.65 13.02L42.25 11.66C36.95 11.36 33.81 10.23 35.23 9.13L41.77 4.06C43.19 2.96 48.63 2.3 53.92 2.6Z",
    shade: { from: [44.34, 2.06], to: [46.15, 17.16] },
    edge: {
      d: "M53.76 2.72L78.17 4.08C83.13 4.36 86.07 5.42 84.74 6.45L78.2 11.52C76.87 12.56 71.77 13.17 66.82 12.89L42.41 11.53C37.45 11.26 34.51 10.2 35.84 9.16L42.38 4.09C43.71 3.06 48.8 2.45 53.76 2.72Z",
      width: 0.58,
      shade: { from: [53.05, 2.55], to: [53.59, 13.48] },
    },
    center: [60.29, 7.81],
    flat: [1, 0.0557, -0.32, 0.248],
  },
  right: {
    d: "M158.2 42.96L164.74 37.88C166.16 36.78 167.31 40.24 167.31 45.6V70.31C167.31 75.68 166.16 80.92 164.74 82.02L158.2 87.09C156.78 88.19 155.63 84.74 155.63 79.38V54.66C155.63 49.3 156.78 44.06 158.2 42.96Z",
    shade: { from: [155.63, 44.95], to: [174.12, 49.01] },
    edge: {
      d: "M158.2 43.58L164.74 38.5C166.07 37.47 167.15 40.7 167.15 45.73V70.44C167.15 75.46 166.07 80.37 164.74 81.4L158.2 86.47C156.87 87.51 155.79 84.27 155.79 79.25V54.53C155.79 49.51 156.87 44.61 158.2 43.58Z",
      width: 0.64,
      shade: { from: [157.97, 43.14], to: [175.94, 49.52] },
    },
    center: [161.47, 62.49],
    flat: [0.268, -0.208, 0, 1],
  },
  front: {
    d: "M13.58 37.92L37.98 39.28C43.28 39.58 47.57 44.16 47.57 49.52V74.24C47.57 79.6 43.28 83.71 37.98 83.42L13.58 82.06C8.28 81.76 3.99 77.17 3.99 71.81V47.1C3.99 41.73 8.28 37.63 13.58 37.92Z",
    shade: { from: [3.99, 37.39], to: [48.08, 83.46] },
    edge: {
      d: "M13.58 38.54L37.98 39.9C42.94 40.18 46.96 44.47 46.96 49.49V74.21C46.96 79.23 42.94 83.07 37.98 82.8L13.58 81.44C8.62 81.16 4.6 76.87 4.6 71.85V47.13C4.6 42.11 8.62 38.26 13.58 38.54Z",
      width: 1.23,
      shade: { from: [12.7, 37.87], to: [35.26, 83.8] },
    },
    center: [25.78, 60.67],
    flat: [1, 0.0557, 0, 1],
  },
};

// The glow of the orange sticker, around the middle of the front.
export const GLOW = {
  d: "M31.97 113.18C31.97 87.83 52.26 68.41 77.29 69.81C102.33 71.2 122.62 92.88 122.62 118.23C122.62 143.58 102.33 163 77.29 161.61C52.26 160.21 31.97 138.53 31.97 113.18Z",
  center: [77.29, 115.71] as [number, number],
  radius: 45.76,
  color: "#FF8A3D",
};

// The plus and the outline of a person, drawn flat around 0,0.
export const PLUS =
  "M-2.62 -9.75C-2.62 -11.2 -1.45 -12.35 0 -12.35C1.45 -12.35 2.62 -11.2 2.62 -9.75V-2.62H9.6C11.05 -2.62 12.2 -1.45 12.2 0C12.2 1.45 11.05 2.62 9.6 2.62H2.62V9.75C2.62 11.2 1.45 12.35 0 12.35C-1.45 12.35 -2.62 11.2 -2.62 9.75V2.62H-9.6C-11.05 2.62 -12.2 1.45 -12.2 0C-12.2 -1.45 -11.05 -2.62 -9.6 -2.62H-2.62V-9.75Z";
export const HEAD = { y: -4, radius: 7.85 };
export const SHOULDERS = "M-15.7 23C-15.7 12.4 -9.6 9.2 0 9.2C9.6 9.2 15.7 12.4 15.7 23Z";

export type Tone = { colors: [string, string]; text: string };

export const NAVY = "#0A1A5E";
const PALE = "#E0E3EF";

// What stands behind people without a picture: three shades per side, so neighbours differ.
export const PERSON: Record<"front" | "right", Tone[]> = {
  front: [
    { colors: ["#A8BEFA", "#819FF8"], text: NAVY },
    { colors: ["#81A0FA", "#597EF4"], text: NAVY },
    { colors: ["#D6E0FA", "#B3C5FA"], text: NAVY },
  ],
  right: [
    { colors: ["#9AB0EF", "#7694ED"], text: NAVY },
    { colors: ["#7695EF", "#5276EA"], text: NAVY },
    { colors: ["#4971E8", "#3158D7"], text: PALE },
  ],
};
export const YOU: Tone = { colors: ["#F5F6FA", "#E0E6FA"], text: "#1A3EB6" };
export const JOIN: Tone = { colors: ["#F5955E", "#F5712D"], text: NAVY };

export const WHITE: Record<Side, [string, string]> = {
  top: ["#FFFFFF", "#EFF3FF"],
  right: ["#DEE5FF", "#CBD7FF"],
  front: ["#F4F6FF", "#DFE7FF"],
};
export const BLUE: Record<Side, [string, string]> = {
  top: ["#95AFFD", "#7690EF"],
  right: ["#6385EC", "#3F60DC"],
  front: ["#6C8EF7", "#4466E5"],
};
// A place nobody has yet.
export const EMPTY = { fill: "#8FA9FF", edge: "#A9C1FF" };

// The cube that turns is made of flat strips. Straight from the front, before any light: a side that
// turns away from the light gets `shade` over it.
export const FLAT = {
  sticker: { size: 45.13, corner: 9.93, rim: 1.26 },
  piece: { size: 52.54, corner: 6.83 },
  top: { gap: "#0A1B5C", piece: ["#2E50B8", "#1A368E"] },
  side: { gap: "#050B2D", piece: ["#122778", "#0A174F"] },
  shade: { color: "#08195F", most: 0.17 },
  shadow: "#03082A",
};

const TONE = {
  pale: { colors: ["#DFE8FF", "#BACCFF"], text: NAVY },
  light: { colors: ["#AFC5FF", "#86A4FD"], text: NAVY },
  middle: { colors: ["#86A5FF", "#5C82F9"], text: "#060E3E" },
  strong: { colors: ["#527CF7", "#3660E4"], text: "#FFFFFF" },
} satisfies Record<string, Tone>;
// Behind people without a picture. The sides take turns, so two that meet never look the same.
export const FLAT_PERSON: Tone[][] = [
  [TONE.light, TONE.middle, TONE.pale],
  [TONE.light, TONE.middle, TONE.strong],
];
export const FLAT_YOU: Tone = { colors: ["#FFFFFF", "#E9EFFF"], text: "#1B3FB8" };
export const FLAT_JOIN: Tone = { colors: ["#FF9A5C", "#FF7429"], text: NAVY };
export const FLAT_WHITE: Tone = { colors: ["#FFFFFF", "#E9EFFF"], text: NAVY };
export const FLAT_BLUE: Tone = { colors: ["#7093FC", "#4669EA"], text: NAVY };
export const FLAT_TOP_WHITE: Tone = { colors: WHITE.top, text: NAVY };
export const FLAT_TOP_BLUE: Tone = { colors: BLUE.top, text: NAVY };
