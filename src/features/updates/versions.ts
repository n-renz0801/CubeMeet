// Versions are written as 1.2.0.
const VERSION = /^\d+\.\d+\.\d+$/;

export function isVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION.test(value);
}

export function isNewer(version: string, than: string): boolean {
  const [a, b] = [version, than].map((text) => text.split(".").map(Number));
  const place = a.findIndex((number, index) => number !== b[index]);
  return place >= 0 && a[place] > b[place];
}

// ask: the question. loading: `share` of it is here, 0 to 1. ready: Android can install it.
export type Step = "ask" | "loading" | "ready" | "failed";
export type Problem = "connection" | "space" | "other";

export type NewVersion = {
  // The version that can be installed. Null: this one is the newest, as far as is known.
  version: string | null;
  // The dialog is on the screen.
  open: boolean;
  step: Step;
  share: number;
  problem: Problem;
  // Android will still ask if CubeMeet may install apps.
  firstTime: boolean;
  // This is the first start after an update.
  updated: boolean;
};

export const NOTHING: NewVersion = {
  version: null,
  open: false,
  step: "ask",
  share: 0,
  problem: "other",
  firstTime: true,
  updated: false,
};
