import { colors } from "@/theme/colors";

// The default community picture: a 3x3 grid of sticker squares generated from the name.
// The same name always gives the same grid (case and surrounding spaces are ignored, so renaming
// "SPACED OUT" to "Spaced Out" does not change the picture). Only these four blues and the ink
// color are used; cube colors stay reserved for meaning.

// 32-bit FNV-1a hash of the text.
function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// Small seeded random number generator (mulberry32): returns numbers from 0 up to 1.
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Nine colors, row by row. Ink is rare so it works as an accent.
export function emblemGrid(name: string): string[] {
  const random = seededRandom(hashText(name.trim().toLowerCase()));
  const cells: string[] = [];
  for (let i = 0; i < 9; i += 1) {
    const roll = random();
    if (roll < 0.12) {
      cells.push(colors.ink);
    } else if (roll < 0.47) {
      cells.push(colors.primary);
    } else if (roll < 0.72) {
      cells.push(colors.tintMid);
    } else {
      cells.push(colors.tintLight);
    }
  }
  return cells;
}
