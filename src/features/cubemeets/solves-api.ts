import { supabase } from "@/lib/supabase";

// Reading and writing one person's solves in a round (Phase 8 slice 8c). Times are hundredths, as
// typed (without the +2). The database decides who may write.

export type SolveKind = "time" | "dnf" | "dns";

export type Solve = { attempt: number; kind: SolveKind; cs: number | null; plus2: boolean };

export async function fetchSolves(roundId: string, profileId: string): Promise<Solve[] | null> {
  try {
    const { data, error } = await supabase
      .from("cubemeet_solves")
      .select("attempt_number, result_kind, centiseconds, penalty")
      .eq("round_id", roundId)
      .eq("profile_id", profileId);
    if (error || !data) return null;
    return data.map((row) => ({
      attempt: row.attempt_number,
      kind: row.result_kind as SolveKind,
      cs: row.centiseconds,
      plus2: row.penalty === "plus2",
    }));
  } catch {
    return null;
  }
}

// `stale: true` means the screen was out of date, so the caller should read everything again.
export type SolveResult =
  // `offline`: there was no answer at all.
  { ok: true } | { ok: false; message: string; stale: boolean; offline?: boolean };

const FAILED = "Couldn\u2019t save. Check your connection and try again.";

const MESSAGES: [string, string][] = [
  ["cubemeet_not_started", "This Cubemeet hasn\u2019t started yet."],
  ["round_not_open", "This round isn\u2019t open for entries."],
  ["round_not_found", "This round isn\u2019t there any more."],
  ["not_in_round", "This person isn\u2019t in the round any more."],
  ["event_ended", "This event has ended."],
  ["invalid_status", "This Cubemeet can\u2019t be changed any more."],
  ["cubemeet_not_found", "You can\u2019t enter times on this Cubemeet."],
  ["invalid_attempt", "The format changed. Close this and try again."],
  ["earlier_attempt_empty", "An earlier attempt has no time now. Close this and try again."],
  ["not_allowed", "Only organizers can change a DNS."],
  ["not_signed_in", "Your session ended. Log in again and try once more."],
];

function failFrom(text: string): SolveResult {
  const found = MESSAGES.find(([code]) => text.includes(code));
  return {
    ok: false,
    message: found ? found[1] : FAILED,
    stale: found !== undefined,
    offline: /network|fetch|timed? ?out/i.test(text),
  };
}

export async function saveSolve(
  roundId: string,
  profileId: string,
  solve: Solve,
): Promise<SolveResult> {
  try {
    const { error } = await supabase.rpc("save_solve", {
      p_round_id: roundId,
      p_profile_id: profileId,
      p_attempt: solve.attempt,
      p_kind: solve.kind,
      p_centiseconds: solve.cs ?? undefined,
      p_penalty: solve.plus2 ? "plus2" : "none",
    });
    return error ? failFrom(error.message ?? "") : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false, offline: true };
  }
}

export async function deleteSolve(
  roundId: string,
  profileId: string,
  attempt: number,
): Promise<SolveResult> {
  try {
    const { error } = await supabase.rpc("delete_solve", {
      p_round_id: roundId,
      p_profile_id: profileId,
      p_attempt: attempt,
    });
    // Already gone counts as done.
    if (!error || error.message?.includes("solve_not_found")) return { ok: true };
    return failFrom(error.message ?? "");
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}

// How a time is typed. Digits fill in from the right, the way cubers write times: 1234 is 12.34 and
// 10534 is 1:05.34. A "." or ":" after one or two digits makes those digits whole seconds or minutes
// instead, so 12.34 and 1:05.34 can also be typed as they are written.

const MAX_DIGITS = 7;

function digitsToText(digits: string): string {
  const padded = digits.padStart(3, "0");
  const parts: string[] = [];
  let whole = padded.slice(0, -2);
  while (whole.length > 2) {
    parts.unshift(whole.slice(-2));
    whole = whole.slice(0, -2);
  }
  return [whole, ...parts].join(":") + "." + padded.slice(-2);
}

// The typed keys as the time they stand for. This is what the person sees and what is saved.
export function typedTime(typed: string): string {
  return /^\d+$/.test(typed) ? digitsToText(typed) : typed;
}

// "12.34", "12.3", "75.34" or "1:05.34" in hundredths. Null when it is not a real time. With a
// colon, the part after it must be under 60.
export function textToCs(text: string): number | null {
  const match = /^(?:(?:(\d{1,2}):)?(\d{1,2}):)?(\d{1,2})(?:\.(\d{0,2}))?$/.exec(text);
  if (!match) return null;
  const [, hours, minutes, seconds, fraction = ""] = match;
  if (minutes !== undefined && Number(seconds) > 59) return null;
  if (hours !== undefined && Number(minutes) > 59) return null;
  const cs =
    Number(hours ?? 0) * 360000 +
    Number(minutes ?? 0) * 6000 +
    Number(seconds) * 100 +
    Number(fraction.padEnd(2, "0"));
  return cs >= 1 && cs <= 8639999 ? cs : null;
}

// A saved time as the digits that type it, so Delete takes off its last digit.
export function csToTyped(cs: number): string {
  const two = (value: number) => String(value).padStart(2, "0");
  const text =
    String(Math.floor(cs / 360000)) +
    two(Math.floor(cs / 6000) % 60) +
    two(Math.floor(cs / 100) % 60) +
    two(cs % 100);
  return text.replace(/^0+/, "");
}

// What a key press does to the typed keys. A key that would not make sense changes nothing.
export function typeKey(typed: string, key: string): string {
  if (key === "delete") return typed.slice(0, -1);
  const plain = !/[.:]/.test(typed);
  if (plain && key !== "." && key !== ":") {
    const digits = (typed + key).replace(/^0+/, "");
    return digits.length > MAX_DIGITS ? typed : digits;
  }
  const [whole, fraction] = typed.split(".");
  const part = whole.split(":").pop() ?? "";
  if (key === ".") {
    if (fraction !== undefined || part.length > 2) return typed;
    return (typed || "0") + (whole.endsWith(":") ? "0." : ".");
  }
  if (key === ":") {
    const allowed = fraction === undefined && part.length >= 1 && part.length <= 2;
    return allowed && whole.split(":").length < 3 ? typed + ":" : typed;
  }
  if (fraction !== undefined) return fraction.length < 2 ? typed + key : typed;
  return part.length < 2 ? typed + key : typed;
}
