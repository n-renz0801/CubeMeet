import { supabase } from "@/lib/supabase";

// Who qualifies from a round (Phase 9, `list_round_advancement`). The database computes it on every
// read. `qualifies` follows the rule alone; `suggested` also follows the organizers' overrides.

export type AdvancementRow = {
  profileId: string;
  qualifies: boolean;
  override: "include" | "exclude" | null;
  suggested: boolean;
  inNext: boolean;
  nextSolves: number;
};

export type AdvancementResult = { ok: true; rows: AdvancementRow[] } | { ok: false };

export async function fetchAdvancement(roundId: string): Promise<AdvancementResult> {
  try {
    const { data, error } = await supabase.rpc("list_round_advancement", { p_round_id: roundId });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      rows: data.map((row) => ({
        profileId: row.profile_id,
        qualifies: row.qualifies,
        override:
          row.override_kind === "include" || row.override_kind === "exclude"
            ? row.override_kind
            : null,
        suggested: row.suggested,
        inNext: row.in_next,
        nextSolves: row.next_solves,
      })),
    };
  } catch {
    return { ok: false };
  }
}

// `stale`: the page was out of date, so read everything again. `startedByOther`: another organizer was
// faster, so the page can follow the new round.
export type ConfirmResult =
  { ok: true } | { ok: false; message: string; stale: boolean; startedByOther?: boolean };

const FAILED = "Couldn\u2019t save. Check your connection and try again.";
const UNAVAILABLE = "Rounds can\u2019t be changed on this Cubemeet any more.";
const MESSAGES: [string, string][] = [
  ["next_round_started", "Someone else has just started it."],
  ["wrong_count", "A result has changed. Look at the list again."],
  ["nobody_advances", "No one has a result yet, so no one can go on."],
  ["round_has_times", "Someone has a time in this round, so the start stays."],
  ["round_not_completed", "This round is live again. Finish it first."],
  ["round_not_started", "This round hasn\u2019t started."],
  ["no_next_round", "There is no next round any more."],
  ["not_in_round", "The people in this round changed. Look at the list again."],
  ["not_confirmed", "The next round hasn\u2019t started."],
  ["cubemeet_not_started", "Start the Cubemeet first."],
  ["invalid_status", UNAVAILABLE],
  ["cubemeet_not_found", UNAVAILABLE],
  ["round_not_found", "This round isn\u2019t there any more."],
  ["not_signed_in", "Your session ended. Log in again and try once more."],
];

async function send(call: PromiseLike<{ error: { message: string } | null }>) {
  try {
    const { error } = await call;
    if (!error) return { ok: true } as const;
    const known = MESSAGES.find(([code]) => (error.message ?? "").includes(code));
    return {
      ok: false,
      message: known ? known[1] : FAILED,
      stale: known !== undefined && known[0] !== "not_signed_in",
      startedByOther: known?.[0] === "next_round_started",
    } as const;
  } catch {
    return { ok: false, message: FAILED, stale: false } as const;
  }
}

// Ends `roundId` and starts the round after it with these people. `leftOut` names those who would go
// on by the rule and do not: only when everyone advances, else the number of places is fixed.
export function startNextRound(
  roundId: string,
  profileIds: string[],
  leftOut: string[],
): Promise<ConfirmResult> {
  return send(
    supabase.rpc("start_next_round", {
      p_round_id: roundId,
      p_profile_ids: profileIds,
      p_left_out: leftOut,
    }),
  );
}

// Takes the start of a round back, while nobody has a time in it.
export function undoRoundStart(roundId: string): Promise<ConfirmResult> {
  return send(supabase.rpc("undo_round_start", { p_round_id: roundId }));
}

// Someone who would be in the next round today and is not ("in"), or the other way round ("out").
export type AdvancementChange = { profileId: string; change: "in" | "out"; nextSolves: number };

// What changed since the next round started, because a result was fixed. Empty when nothing did, and
// also when it cannot be read: the card can wait for the next refresh.
export async function fetchAdvancementChanges(roundId: string): Promise<AdvancementChange[]> {
  try {
    const { data, error } = await supabase.rpc("list_advancement_changes", { p_round_id: roundId });
    if (error || !data) return [];
    return data.map((row) => ({
      profileId: row.profile_id,
      change: row.change === "in" ? "in" : "out",
      nextSolves: row.next_solves,
    }));
  } catch {
    return [];
  }
}

// Leaves the next round as it is.
export function keepAdvancement(roundId: string): Promise<ConfirmResult> {
  return send(supabase.rpc("keep_advancement", { p_round_id: roundId }));
}

// The people of the next round become exactly these. Whoever drops out loses their solves in it.
export function confirmAdvancement(roundId: string, profileIds: string[]): Promise<ConfirmResult> {
  return send(
    supabase.rpc("confirm_advancement", { p_round_id: roundId, p_profile_ids: profileIds }),
  );
}

// The live standing of an Ongoing round (`list_round_standing`): unfinished results are placed too.
export type Standing = { rank: number; qualifies: boolean };
export type StandingResult = { ok: true; byProfile: Map<string, Standing> } | { ok: false };

export async function fetchStanding(roundId: string): Promise<StandingResult> {
  try {
    const { data, error } = await supabase.rpc("list_round_standing", { p_round_id: roundId });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      byProfile: new Map(
        data.map((row) => [row.profile_id, { rank: row.live_rank, qualifies: row.live_qualifies }]),
      ),
    };
  } catch {
    return { ok: false };
  }
}
