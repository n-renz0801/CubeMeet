// The cards under Lately, taken from Figma ("Final 2 Home", drawn 318 by 348). Colors that exist only
// in these drawings live here.

export const CARD = { width: 318, height: 348 };

export const CARD_LIGHT = {
  base: [
    { offset: 0, color: "#0A1857" },
    { offset: 0.6, color: "#17359F" },
    { offset: 1, color: "#1B3FB8" },
  ],
  glow: [
    { offset: 0, color: "#5B87FF", opacity: 0.9 },
    { offset: 0.22, color: "#517EFA", opacity: 0.67 },
    { offset: 0.45, color: "#3E6CF0", opacity: 0.45 },
    { offset: 1, color: "#3E6CF0", opacity: 0 },
  ],
};

// Stickers in the air. `blur` is how far one is out of focus.
export type Loose = {
  left: number;
  top: number;
  width: number;
  height: number;
  turn: number;
  soft: boolean;
  corner: number;
  opacity: number;
  blur: number;
};
const loose = (
  left: number,
  top: number,
  width: number,
  turn: number,
  height: number,
  soft: boolean,
  corner: number,
  opacity: number,
  blur: number,
): Loose => ({ left, top, width, height, turn, soft, corner, opacity, blur });
export const LOOSE: Loose[] = [
  loose(-22, 14, 76, -28, 23.6, true, 6.08, 0.5, 9),
  loose(268, 50, 88, 34, 26.4, true, 7.04, 0.42, 11),
  loose(18, 158, 36, 18, 10.8, true, 2.88, 0.5, 4),
  loose(46, 82, 28, -42, 8.4, false, 2.24, 0.8, 1.6),
  loose(243, 37, 26, 22, 8.6, false, 2.08, 0.85, 1.2),
  loose(273, 175, 26, -24, 8.1, false, 2.08, 0.5, 2.6),
  loose(84, 30, 16, -18, 5.6, false, 1.28, 0.95, 0),
  loose(215, 19, 14, 48, 4.2, false, 1.12, 0.9, 0),
  loose(258, 124, 16, -36, 5, false, 1.28, 0.9, 0),
  loose(46, 134, 12, 30, 4.2, false, 0.96, 0.8, 0),
];
export const LOOSE_COLOR = { soft: "#7C9DFF", from: "#FFFFFF", to: "#B9CBFF" };

// The crown on a record, 78 by 78.
export const CROWN = {
  outline: "M17.063 28.031L29.25 40.219L39 20.719L48.75 40.219L60.938 28.031L56.063 52.406H21.938Z",
  right: "M39 20.719L48.75 40.219L60.938 28.031L56.063 52.406H39Z",
  left: "M21.938 52.406L17.063 28.031L29.25 40.219L39 52.406Z",
  tips: [
    [17.063, 24.375],
    [39, 16.453],
    [60.938, 24.375],
  ],
  behind: "#2B52D3",
  white: "#FFFFFF",
  rightColors: ["#D3DFFF", "#8FAEFF"],
  leftColors: ["#FFFFFF", "#C3D3FF"],
  bandColors: ["#FFFFFF", "#C9D8FF"],
};
