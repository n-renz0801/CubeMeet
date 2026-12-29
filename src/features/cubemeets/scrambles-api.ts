import { supabase } from "@/lib/supabase";

// The scrambles of a round, for organizers (Phase 11). The database returns no rows to anyone else.
export type Scramble = {
  id: string;
  // null: hidden. Nobody reads a scramble before its round starts, organizers included.
  body: string | null;
  // null: a spare.
  attempt: number | null;
  // Set: a redo for one person.
  profileId: string | null;
};

// `timed` holds the attempt numbers that someone already has a solve on.
export type ScrambleData = { items: Scramble[]; timed: Set<number> };

export async function fetchScrambles(
  roundId: string,
): Promise<{ ok: true; data: ScrambleData } | { ok: false }> {
  try {
    const [list, solves] = await Promise.all([
      supabase.rpc("list_round_scrambles", { p_round_id: roundId }),
      supabase.from("cubemeet_solves").select("attempt_number").eq("round_id", roundId),
    ]);
    if (list.error || !list.data || solves.error || !solves.data) return { ok: false };
    return {
      ok: true,
      data: {
        items: list.data.map((row) => ({
          id: row.scramble_id,
          body: row.body as string | null,
          attempt: row.attempt_number ?? null,
          profileId: row.profile_id ?? null,
        })),
        timed: new Set(solves.data.map((row) => row.attempt_number)),
      },
    };
  } catch {
    return { ok: false };
  }
}

// `ready`: attempts with a scramble for everyone. `total` also counts the ones given to one person.
export type ScrambleCount = { ready: number; spare: number; total: number };

export function countOf(items: Pick<Scramble, "attempt" | "profileId">[]): ScrambleCount {
  return {
    ready: items.filter((item) => item.attempt !== null && item.profileId === null).length,
    spare: items.filter((item) => item.attempt === null).length,
    total: items.length,
  };
}

// How many scrambles each round has. Null when one could not be read.
export async function countScrambles(
  roundIds: string[],
): Promise<Map<string, ScrambleCount> | null> {
  try {
    const lists = await Promise.all(
      roundIds.map((id) => supabase.rpc("list_round_scrambles", { p_round_id: id })),
    );
    if (lists.some((list) => list.error || !list.data)) return null;
    return new Map(
      roundIds.map((id, index) => [
        id,
        countOf(
          (lists[index].data ?? []).map((row) => ({
            attempt: row.attempt_number ?? null,
            profileId: row.profile_id ?? null,
          })),
        ),
      ]),
    );
  } catch {
    return null;
  }
}

export type ScrambleResult =
  | { ok: true }
  // `noSpare`: there is nothing left to put in its place. `noScramble`: that attempt has none.
  // `line`: one of the lines is the problem.
  | {
      ok: false;
      message: string;
      stale: boolean;
      noSpare?: boolean;
      noScramble?: boolean;
      line?: boolean;
    };

const FAILED = "Couldn\u2019t save. Check your connection and try again.";
const MESSAGES: [string, string][] = [
  ["no_scrambles", "Enter between 1 and 100 lines, one scramble each."],
  ["attempt_has_time", "Someone already has a time on this attempt."],
  ["no_spare", "There are no spares left."],
  ["scramble_not_found", "That attempt has no scramble to replace."],
  ["event_ended", "This event has ended. Reopen it to change its scrambles."],
  ["invalid_status", "Scrambles can\u2019t be changed on this Cubemeet any more."],
  ["cubemeet_not_found", "Scrambles can\u2019t be changed on this Cubemeet any more."],
  ["round_not_found", "This round isn\u2019t there any more."],
];

function failFrom(text: string): ScrambleResult {
  const line = /(invalid_scramble|scramble_used):(\d+)/.exec(text);
  if (line) {
    const problem =
      line[1] === "scramble_used"
        ? " was used before. Take it out to add the rest."
        : " doesn\u2019t fit this event. Fix it to add the rest.";
    return { ok: false, message: "Line " + line[2] + problem, stale: false, line: true };
  }
  const known = MESSAGES.find(([code]) => text.includes(code));
  return {
    ok: false,
    message: known ? known[1] : FAILED,
    stale: known !== undefined && known[0] !== "no_scrambles",
    noSpare: known?.[0] === "no_spare",
    noScramble: known?.[0] === "scramble_not_found",
  };
}

export async function addScrambles(roundId: string, text: string): Promise<ScrambleResult> {
  try {
    const { error } = await supabase.rpc("add_round_scrambles", {
      p_round_id: roundId,
      p_lines: text.split("\n"),
    });
    return error ? failFrom(error.message) : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}

export async function replaceScramble(roundId: string, attempt: number): Promise<ScrambleResult> {
  try {
    const { error } = await supabase.rpc("replace_round_scramble", {
      p_round_id: roundId,
      p_attempt: attempt,
    });
    return error ? failFrom(error.message) : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}

// What the entry sheet shows for one person: the scrambles the caller may see, by attempt, and
// whether a spare is left (only organizers learn that).
export type EntryScrambles = {
  byAttempt: Map<number, string>;
  hasSpare: boolean;
  // They could not be read, so an attempt without one says nothing.
  failed: boolean;
};

export async function fetchEntryScrambles(
  roundId: string,
  profileId: string,
  organizer: boolean,
): Promise<EntryScrambles> {
  const none = { byAttempt: new Map<number, string>(), hasSpare: false, failed: true };
  try {
    const [shown, all] = await Promise.all([
      supabase.rpc("list_attempt_scrambles", { p_round_id: roundId, p_profile_id: profileId }),
      organizer ? fetchScrambles(roundId) : null,
    ]);
    if (shown.error || !shown.data) return none;
    return {
      byAttempt: new Map(shown.data.map((row) => [row.attempt_number, row.body])),
      hasSpare: all?.ok === true && all.data.items.some((item) => item.attempt === null),
      failed: false,
    };
  } catch {
    return none;
  }
}

export async function giveRedo(
  roundId: string,
  profileId: string,
  attempt: number,
): Promise<ScrambleResult> {
  try {
    const { error } = await supabase.rpc("give_redo_scramble", {
      p_round_id: roundId,
      p_profile_id: profileId,
      p_attempt: attempt,
    });
    return error ? failFrom(error.message) : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}
