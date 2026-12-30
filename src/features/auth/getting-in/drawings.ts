// Shapes and colors of the badge, its strap and the cube of the code, from the approved preview. Colors
// that exist only in these drawings live here.

export const SKY = "#122C90";

export const STRAP = {
  left: ["#C9D8FF", "#F1F5FF"],
  right: ["#93ACF7", "#C3D2FF"],
  hook: "M-4 -1H4A5.5 5.5 0 0 1 9.5 4.5V20A9.5 9.5 0 0 1 -9.5 20V4.5A5.5 5.5 0 0 1 -4 -1ZM-3.5 4A1 1 0 0 0 -5 5V20A5 5 0 0 0 5 20V5A1 1 0 0 0 3.5 4Z",
  hookFill: "#EEF3FF",
};

export const BADGE = {
  shadow: "0px 18px 44px rgba(6, 14, 62, 0.3), 0px 2px 6px rgba(6, 14, 62, 0.12)",
  blue: "#2C57DB",
  // The light behind the logo; its middle is the glow of the stage.
  light: ["#2F5CE2", "#2349C6"],
  slot: "#0B1C68",
  slotShadow: "inset 0px 2px 3px rgba(2, 6, 32, 0.6)",
  whiteSlot: "#24408F",
  whiteSlotShadow: "inset 0px 2px 3px rgba(6, 14, 62, 0.5)",
};

// The cube, around its middle in a box of 280. One sticker per side: the others are the same shape,
// moved by STEP.
export type CubeSide = "top" | "left" | "right";
type Shape = { d: string; from: [number, number]; to: [number, number]; fill: [string, string] };

export const CUBE_BODY: Shape[] = [
  {
    d: "M86.6 46.54A6 6 0 0 1 83.6 51.73L9 94.8A6 6 0 0 1 0 89.61L0 3.46A6 6 0 0 1 3 -1.73L77.6 -44.8A6 6 0 0 1 86.6 -39.61Z",
    from: [0, -50],
    to: [86.6, 100],
    fill: ["#0F267C", "#0A1B60"],
  },
  {
    d: "M-86.6 46.54A6 6 0 0 0 -83.6 51.73L-9 94.8A6 6 0 0 0 0 89.61L0 3.46A6 6 0 0 0 -3 -1.73L-77.6 -44.8A6 6 0 0 0 -86.6 -39.61Z",
    from: [-86.6, -50],
    to: [0, 100],
    fill: ["#142F92", "#0E2476"],
  },
  {
    d: "M-3 -98.27A6 6 0 0 1 3 -98.27L77.6 -55.2A6 6 0 0 1 77.6 -44.8L3 -1.73A6 6 0 0 1 -3 -1.73L-77.6 -44.8A6 6 0 0 1 -77.6 -55.2Z",
    from: [-86.6, -100],
    to: [86.6, 0],
    fill: ["#2B4FC6", "#1F3FAE"],
  },
];

export const CUBE_STICKER: Record<CubeSide, Shape & { white: [string, string] }> = {
  // The outer one at the bottom of the right side.
  right: {
    d: "M84.38 45.37A5.8 5.8 0 0 1 81.48 50.39L68.66 57.79A5.8 5.8 0 0 1 59.96 52.77L59.96 37.97A5.8 5.8 0 0 1 62.86 32.94L75.68 25.54A5.8 5.8 0 0 1 84.38 30.56Z",
    from: [59.96, 20.52],
    to: [84.38, 62.82],
    fill: ["#5A7FF5", "#3D63E4"],
    white: ["#E3EBFF", "#C1D1FF"],
  },
  left: {
    d: "M-84.38 45.37A5.8 5.8 0 0 0 -81.48 50.39L-68.66 57.79A5.8 5.8 0 0 0 -59.96 52.77L-59.96 37.97A5.8 5.8 0 0 0 -62.86 32.94L-75.68 25.54A5.8 5.8 0 0 0 -84.38 30.56Z",
    from: [-84.38, 20.52],
    to: [-59.96, 62.82],
    fill: ["#6E90FB", "#4A70EE"],
    white: ["#FFFFFF", "#EEF3FF"],
  },
  // The one at the back corner.
  top: {
    d: "M-2.9 -95.76A5.8 5.8 0 0 1 2.9 -95.76L15.72 -88.36A5.8 5.8 0 0 1 15.72 -78.31L2.9 -70.91A5.8 5.8 0 0 1 -2.9 -70.91L-15.72 -78.31A5.8 5.8 0 0 1 -15.72 -88.36Z",
    from: [-24.42, -97.43],
    to: [24.42, -69.23],
    fill: ["#94ACFC", "#7090F7"],
    white: ["#FFFFFF", "#F3F6FF"],
  },
};

// How far the next column (inwards; on the top to the left) and the next row (up; on the top to the
// right) lie.
export const CUBE_STEP: Record<CubeSide, { column: [number, number]; row: [number, number] }> = {
  right: { column: [-28.87, 16.67], row: [0, -33.33] },
  left: { column: [28.87, 16.67], row: [0, -33.33] },
  top: { column: [-28.87, 16.67], row: [28.87, 16.67] },
};

// The stickers that are white from the start.
export const CUBE_WHITE = ["right00", "right01", "left00", "left01", "top20", "top02"];
// The upper row of both sides, from left to right: each digit of the code turns one white.
export const CUBE_DIGITS: { side: CubeSide; column: number }[] = [
  { side: "left", column: 0 },
  { side: "left", column: 1 },
  { side: "left", column: 2 },
  { side: "right", column: 2 },
  { side: "right", column: 1 },
  { side: "right", column: 0 },
];

// The cube that turns and becomes the logo (morph-cube.tsx). Its plastic on each side, and the inside
// that shows while a layer turns.
export const CUBE_PLASTIC: Record<CubeSide, [string, string]> = {
  right: CUBE_BODY[0].fill,
  left: CUBE_BODY[1].fill,
  top: CUBE_BODY[2].fill,
};
export const CUBE_CUT: [string, string] = ["#0C1F6B", "#081650"];
// The arms and heads of the logo.
export const ARM: Record<
  "left" | "right" | "hand" | "headLeft" | "headRight",
  { from: [number, number]; to: [number, number]; fill: [string, string] }
> = {
  left: { from: [-86.6, -50], to: [-34.64, 80], fill: ["#FFFFFF", "#EEF3FF"] },
  right: { from: [0, 0], to: [86.6, 50], fill: ["#E9EFFF", "#C2D1FF"] },
  hand: { from: [0, 0], to: [20.78, 21.33], fill: ["#E9EFFF", "#C2D1FF"] },
  headLeft: { from: [-91, -69.5], to: [-42.4, -41.5], fill: ["#FFFFFF", "#E3EBFF"] },
  headRight: { from: [42.4, -69.5], to: [91, -41.5], fill: ["#EEF3FF", "#C9D7FF"] },
};
