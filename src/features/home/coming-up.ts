import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { makeMutable } from "react-native-reanimated";

import { ease, part } from "@/features/auth/getting-in/motion";

// Home comes up out of the logo: the logo of the screen before becomes the cube of Home, which turns
// into its place, and everything else follows. The screen before says where its logo stands; from then
// on ComingUp (in the root layout) draws it, over whatever is changed under it. When the app opens for
// someone who is logged in, that logo is the one of the splash, and it goes faster. Only in memory.

// Seconds.
export const COMING_LENGTH = 3;
// When the app opens: 3 s at this speed, after a short rest, is 1.7 s.
export const OPENING = { speed: 1.9, rest: 0.12 };

// The middle of the cube and the size of its box (MorphCube), on the screen.
// `light` is how far down the light behind it stands, when that is not at the logo; null is no light.
export type LogoPlace = { x: number; y: number; size: number; light?: number | null };
export type CubePlace = { x: number; y: number; cell: number };

export type Coming = {
  from: LogoPlace;
  // The logo waits for Home, then Home comes up out of it (plays), or it only fades away.
  step: "waits" | "plays" | "fades";
  // The place of the cube on Home, once it is known.
  to: CubePlace | null;
  // The app has just opened.
  opening: boolean;
};

// How far it is. At the end everything stands in its place, and that is where it is all other times.
export const comingTime = makeMutable(COMING_LENGTH);

let coming: Coming | null = null;
// How the app opens is decided. Until then the splash stands over it. A browser has no splash.
let opened = Platform.OS === "web";
const listeners = new Set<() => void>();

function change(next: Coming | null) {
  coming = next;
  listeners.forEach((listener) => listener());
}

// Call it just before going to Home.
export function comeUp(from: LogoPlace) {
  comingTime.set(0);
  change({ from, step: "waits", to: null, opening: false });
}
export function openInto(from: LogoPlace) {
  comingTime.set(0);
  // A moment later: what is drawn at once still reads the old time, and the tabs would stand there.
  setTimeout(() => {
    if (opened) return;
    opened = true;
    change({ from, step: "waits", to: null, opening: true });
  }, 50);
}
export function openAsIs() {
  if (opened) return;
  opened = true;
  comingTime.set(COMING_LENGTH);
  change(coming);
}
// Home is drawn under the logo, with its cube in this place.
export function playComing(to: CubePlace) {
  if (coming?.step === "waits") change({ ...coming, step: "plays", to });
}
export function fadeComing() {
  if (coming?.step !== "waits") return;
  comingTime.set(COMING_LENGTH);
  change({ ...coming, step: "fades" });
}
export function cameUp() {
  comingTime.set(COMING_LENGTH);
  change(null);
}

function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useComing(): Coming | null {
  return useSyncExternalStore(
    listen,
    () => coming,
    () => null,
  );
}
export function useOpened(): boolean {
  return useSyncExternalStore(
    listen,
    () => opened,
    () => opened,
  );
}

// When each part comes, how long it takes and from how far below.
const PARTS = {
  stage: [0.45, 1.1, 0],
  brand: [1.5, 0.7, 0],
  tools: [1.56, 0.7, 0],
  title: [1.6, 0.8, 16],
  lines: [1.7, 0.8, 14],
  round: [1.74, 0.8, 14],
  ticket: [1.84, 0.85, 28],
} as const;
export type RisingPart = keyof typeof PARTS;

export function risen(name: RisingPart, time: number): { opacity: number; y: number } {
  "worklet";
  const [start, length, below] = PARTS[name];
  return {
    opacity: ease.fade(part(time, start, start + 0.8 * length)),
    y: below * (1 - ease.enter(part(time, start, start + length))),
  };
}
// The white sheet and the pill with the tabs, 0 to 1.
export function sheetUp(time: number): number {
  "worklet";
  return ease.move(part(time, 1.35, 2.6));
}
export function pillUp(time: number): number {
  "worklet";
  return ease.enter(part(time, 1.85, 2.6));
}
