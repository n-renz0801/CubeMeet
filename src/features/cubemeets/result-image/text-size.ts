import sizes from "./text-widths.json";

// How wide a text of the picture is, without drawing it. The numbers come from the fonts themselves
// (scripts/build-text-widths.py).

// The names under which the fonts are loaded in src/app/_layout.tsx.
export type Font = keyof typeof sizes.fonts;
export const HEAVY = "RedHatDisplay_800ExtraBold";
export const BLACK = "RedHatDisplay_900Black";
export const MEDIUM = "Figtree_500Medium";
export const SEMIBOLD = "Figtree_600SemiBold";
export const BOLD = "Figtree_700Bold";

type Pairs = Record<string, number>;

const signs = new Map<Font, Map<string, number>>();

function signsOf(font: Font): Map<string, number> {
  let table = signs.get(font);
  if (!table) {
    table = new Map();
    for (const [width, all] of Object.entries(sizes.fonts[font].widths)) {
      for (const sign of all) table.set(sign, Number(width));
    }
    signs.set(font, table);
  }
  return table;
}

// `spacing` is a share of the text size, between all signs.
export function widthOf(text: string, font: Font, size: number, spacing = 0): number {
  const table = signsOf(font);
  const pairs: Pairs = sizes.fonts[font].pairs;
  let before = "";
  let sum = 0;
  let count = 0;
  for (const sign of text) {
    // A sign the font does not have comes from a font of the phone. Those are about as wide as high.
    sum += (table.get(sign) ?? 1000) + (pairs[before + sign] ?? 0);
    before = sign;
    count += 1;
  }
  return (sum / 1000 + count * spacing) * size;
}

// Where every sign of a text starts.
export function placesOf(text: string, font: Font, size: number, spacing: number): number[] {
  const all = Array.from(text);
  return all.map((sign, at) => {
    const upTo = all.slice(0, at + 1).join("");
    return widthOf(upTo, font, size, spacing) - widthOf(sign, font, size, spacing);
  });
}

// How far the middle of the signs is above the line they stand on.
export function middleOf(font: Font, size: number, digits: boolean): number {
  return ((digits ? sizes.fonts[font].digit : sizes.fonts[font].capital) * size) / 1000;
}

// Where the line lies on which a text stands, from the top of a row that is `height` high.
export function lineIn(height: number, font: Font, size: number): number {
  const { ascent, descent } = sizes.fonts[font];
  return (height + ((ascent - descent) * size) / 1000) / 2;
}

// The box of the picture of an event, by its sign in the icon font: left, bottom, right, top.
export function iconBox(sign: string): number[] | undefined {
  return (sizes.icons as Record<string, number[]>)[sign];
}

// The size at which a text fits, never above `size` or under `least`.
export function fit(
  text: string,
  font: Font,
  size: number,
  room: number,
  spacing = 0,
  least = 0,
): number {
  const width = widthOf(text, font, size, spacing);
  return width <= room ? size : Math.max(least, (size * room) / width);
}

// The text with dots at the end when it does not fit.
export function cut(text: string, font: Font, size: number, room: number, spacing = 0): string {
  if (widthOf(text, font, size, spacing) <= room) return text;
  const all = Array.from(text);
  while (all.length > 2) {
    all.pop();
    const shorter = all.join("").trimEnd() + "\u2026";
    if (widthOf(shorter, font, size, spacing) <= room) return shorter;
  }
  return all.join("") + "\u2026";
}

// The most even way to break a text into two lines, or null when a line would still be too long.
export function split(
  text: string,
  font: Font,
  size: number,
  room: number,
  spacing: number,
): string[] | null {
  if (widthOf(text, font, size, spacing) <= room) return [text];
  const words = text.split(" ");
  let best: string[] | null = null;
  let least = Infinity;
  for (let at = 1; at < words.length; at++) {
    const pair = [words.slice(0, at).join(" "), words.slice(at).join(" ")];
    const [one, two] = pair.map((line) => widthOf(line, font, size, spacing));
    if (Math.max(one, two) <= room && Math.abs(one - two) < least) {
      least = Math.abs(one - two);
      best = pair;
    }
  }
  return best;
}

// One line a little smaller if that is enough, else two lines, which get smaller until every word
// fits. Never more than two: what is still too long ends in dots.
export function linesOf(
  text: string,
  font: Font,
  size: number,
  room: number,
  { spacing = -0.01, single = 0.9, least = 0.62 } = {},
): { size: number; lines: string[] } {
  const one = fit(text, font, size, room, spacing);
  if (one >= size * single) return { size: one, lines: [text] };
  for (let share = single; share >= least; share -= 0.03) {
    const lines = split(text, font, size * share, room, spacing);
    if (lines) return { size: size * share, lines };
  }
  const small = size * least;
  const words = text.split(" ");
  let first = words[0];
  let taken = 1;
  while (
    taken < words.length &&
    widthOf(first + " " + words[taken], font, small, spacing) <= room
  ) {
    first += " " + words[taken];
    taken += 1;
  }
  const rest = words.slice(taken).join(" ");
  return {
    size: small,
    lines: [first, rest].filter(Boolean).map((line) => cut(line, font, small, room, spacing)),
  };
}
