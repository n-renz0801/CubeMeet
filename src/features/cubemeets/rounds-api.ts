import { supabase } from "@/lib/supabase";

import type { CubemeetStatus } from "./cubemeets-api";

// Database access for the rounds of a Cubemeet (Phase 7 slice 7b). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9 (bullet "Phase 7 slice 7b rounds"): rounds are
// numbered in order per event; only the LAST round of an event can be removed; a round starts by hand,
// once its Cubemeet is Ongoing and the round before it is Completed; the solve format is picked when
// the round is added (Average of 5 preselected) and can change later. The creator and organizers of an Upcoming or Ongoing
// Cubemeet change rounds; everyone who can read the Cubemeet can read them.

export type RoundFormat = "bo1" | "bo2" | "bo3" | "bo5" | "mo3" | "ao5";
export type RoundStatus = "upcoming" | "ongoing" | "completed";

// The formats in the order the sheets list them (Average of 5 first, the default).
export const ROUND_FORMATS: { code: RoundFormat; name: string }[] = [
  { code: "ao5", name: "Average of 5" },
  { code: "mo3", name: "Mean of 3" },
  { code: "bo5", name: "Best of 5" },
  { code: "bo3", name: "Best of 3" },
  { code: "bo2", name: "Best of 2" },
  { code: "bo1", name: "Best of 1" },
];
export const DEFAULT_FORMAT: RoundFormat = "ao5";

export const ROUND_STATUSES: { code: RoundStatus; name: string }[] = [
  { code: "upcoming", name: "Upcoming" },
  { code: "ongoing", name: "Ongoing" },
  { code: "completed", name: "Completed" },
];

// How many attempts count in each format.
export const FORMAT_ATTEMPTS: Record<RoundFormat, number> = {
  ao5: 5,
  mo3: 3,
  bo5: 5,
  bo3: 3,
  bo2: 2,
  bo1: 1,
};

// Whether an average or mean decides the rank. In the other formats the best single does.
export function hasAverage(code: RoundFormat): boolean {
  return code === "ao5" || code === "mo3";
}

export function formatName(code: RoundFormat): string {
  return ROUND_FORMATS.find((item) => item.code === code)?.name ?? code;
}

export function statusName(code: RoundStatus): string {
  return ROUND_STATUSES.find((item) => item.code === code)?.name ?? code;
}

// Who advances from a round to the next one (Phase 9). `value` is null for "all".
export type QualifyMethod = "all" | "top_n" | "top_percent";
export type QualifyRule = { method: QualifyMethod; value: number | null };

export const QUALIFY_METHODS: { code: QualifyMethod; name: string }[] = [
  { code: "all", name: "All" },
  { code: "top_n", name: "Top N" },
  { code: "top_percent", name: "Top %" },
];
export const DEFAULT_RULE: QualifyRule = { method: "all", value: null };

export function ruleText(rule: QualifyRule): string {
  if (rule.method === "top_n") return "Top " + rule.value + " advance";
  if (rule.method === "top_percent") return "Top " + rule.value + "% advance";
  return "Everyone with a result advances";
}

function toMethod(value: string): QualifyMethod {
  return value === "top_n" || value === "top_percent" ? value : "all";
}

// One round. `eventStatus` is the derived status of its event (the same on every round of it).
export type Round = {
  id: string;
  eventCode: string;
  number: number;
  format: RoundFormat;
  status: RoundStatus;
  eventStatus: RoundStatus;
  rule: QualifyRule;
  advancementConfirmed: boolean;
  // Its start was undone and it has not started since: someone may have seen the first scramble.
  startUndone: boolean;
};

// The rounds of one event, in order.
export function roundsOf(rounds: Round[], eventCode: string): Round[] {
  return rounds.filter((round) => round.eventCode === eventCode);
}

// "Round 2", and "Final" for the last round of its event. `rounds` may hold other events too.
export function roundName(round: Round, rounds: Round[]): string {
  const last = !rounds.some(
    (item) => item.eventCode === round.eventCode && item.number > round.number,
  );
  return last ? "Final" : "Round " + round.number;
}

// The same inside a sentence: "the Final", "Round 2".
export function inWords(name: string): string {
  return name === "Final" ? "the Final" : name;
}

export type RoundsResult = { ok: true; items: Round[] } | { ok: false };

// `stale: true` means the page was out of date (the round or event is gone, the Cubemeet changed
// status, or the caller's rights changed), so the caller should read everything again.
export type ChangeRoundsResult = { ok: true } | { ok: false; message: string; stale: boolean };

function toFormat(value: string): RoundFormat {
  return ROUND_FORMATS.some((item) => item.code === value)
    ? (value as RoundFormat)
    : DEFAULT_FORMAT;
}

function toStatus(value: string): RoundStatus {
  return value === "ongoing" || value === "completed" ? value : "upcoming";
}

// Why nothing of a round can be used yet, in one line, or null. The database keeps the same rule:
// until then nobody starts it, enters a time or sees a scramble. `rounds` may hold other events too.
export function roundLock(round: Round, rounds: Round[], cubemeet: CubemeetStatus): string | null {
  if (cubemeet === "draft" || cubemeet === "upcoming") {
    return "Rounds can start once the Cubemeet has started.";
  }
  if (round.status !== "upcoming") return null;
  const waitsFor = rounds.find(
    (item) =>
      item.eventCode === round.eventCode &&
      item.number < round.number &&
      item.status !== "completed",
  );
  return waitsFor ? "Round " + waitsFor.number + " must be finished first." : null;
}

// The statuses a round can have now, its own included.
export function allowedStatuses(
  round: Round,
  rounds: Round[],
  cubemeet: CubemeetStatus,
): RoundStatus[] {
  const locked = roundLock(round, rounds, cubemeet) !== null;
  const nextStarted = rounds.some(
    (item) =>
      item.eventCode === round.eventCode &&
      item.number > round.number &&
      item.status !== "upcoming",
  );
  return ROUND_STATUSES.map((item) => item.code).filter((code) => {
    if (code === round.status) return true;
    if (code !== "completed" && nextStarted) return false;
    return code === "upcoming" || !locked;
  });
}

// The round of one event that people want now: the one being solved, else the next one that can
// start, else the newest with results.
export function currentRound(rounds: Round[]): Round | null {
  const ongoing = rounds.find((round) => round.status === "ongoing");
  if (ongoing) return ongoing;
  const next = rounds.findIndex((round) => round.status === "upcoming");
  if (next < 0) return rounds[rounds.length - 1] ?? null;
  const before = rounds[next - 1];
  return before === undefined || before.advancementConfirmed ? rounds[next] : before;
}

// "No rounds yet", or "2 rounds · Ongoing" (the rounds of ONE event).
export function roundSummary(rounds: Round[], ended = false): string {
  if (rounds.length === 0) return "No rounds yet";
  const count = rounds.length === 1 ? "1 round" : rounds.length + " rounds";
  return count + " \u00b7 " + (ended ? "Ended" : statusName(rounds[0].eventStatus));
}

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const UNAVAILABLE_MESSAGE = "Rounds can\u2019t be changed on this Cubemeet any more.";
const INVALID_MESSAGE = "That choice isn\u2019t available. Close this and try again.";
const EVENT_GONE_MESSAGE = "This event isn\u2019t on the Cubemeet any more.";
const ROUND_GONE_MESSAGE = "This round isn\u2019t there any more.";
const NOT_LAST_MESSAGE = "Only the last round of an event can be removed.";
const ADD_FAILED_MESSAGE = "Couldn\u2019t add the round. Check your connection and try again.";
const CHANGE_FAILED_MESSAGE = "Couldn\u2019t save the change. Check your connection and try again.";
const REMOVE_FAILED_MESSAGE =
  "Couldn\u2019t remove this round. Check your connection and try again.";

function fail(message: string, stale = false): { ok: false; message: string; stale: boolean } {
  return { ok: false, message, stale };
}

// The database functions raise errors whose message text is the code.
function failFrom(text: string, fallback: string) {
  if (
    text.includes("invalid_round_status") ||
    text.includes("invalid_format") ||
    text.includes("invalid_qualification")
  ) {
    return fail(INVALID_MESSAGE);
  }
  if (text.includes("cubemeet_not_started")) {
    return fail("Start the Cubemeet first. Its rounds can start after that.", true);
  }
  if (text.includes("previous_round_not_completed")) {
    return fail("Finish the round before this one first.", true);
  }
  if (text.includes("next_round_started")) {
    return fail("The next round has started, so this one stays finished.", true);
  }
  if (text.includes("event_ended")) {
    return fail("This event has ended. Reopen it to change its rounds.", true);
  }
  if (text.includes("not_last_round")) return fail(NOT_LAST_MESSAGE, true);
  if (text.includes("event_not_found")) return fail(EVENT_GONE_MESSAGE, true);
  if (text.includes("round_not_found")) return fail(ROUND_GONE_MESSAGE, true);
  if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
    return fail(UNAVAILABLE_MESSAGE, true);
  }
  if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
  return fail(fallback);
}

// Every round of one Cubemeet: events in catalog order, rounds in number order.
export async function fetchRounds(cubemeetId: string): Promise<RoundsResult> {
  try {
    const { data, error } = await supabase.rpc("list_cubemeet_rounds", {
      p_cubemeet_id: cubemeetId,
    });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      items: data.map((row) => ({
        id: row.round_id,
        eventCode: row.event_code,
        number: row.round_number,
        format: toFormat(row.solve_format),
        status: toStatus(row.status),
        eventStatus: toStatus(row.event_status),
        rule: { method: toMethod(row.qualify_method), value: row.qualify_value },
        advancementConfirmed: row.advancement_confirmed_at !== null,
        startUndone: row.start_undone === true,
      })),
    };
  } catch {
    return { ok: false };
  }
}

export type AddRoundResult =
  { ok: true; roundId: string } | { ok: false; message: string; stale: boolean };

export async function addRound(
  cubemeetId: string,
  eventCode: string,
  format: RoundFormat,
): Promise<AddRoundResult> {
  try {
    const { data, error } = await supabase.rpc("add_round", {
      p_cubemeet_id: cubemeetId,
      p_event_code: eventCode,
      p_solve_format: format,
    });
    if (!error && data) return { ok: true, roundId: data };
    return failFrom(error?.message ?? "", ADD_FAILED_MESSAGE);
  } catch {
    return fail(ADD_FAILED_MESSAGE);
  }
}

export async function changeRoundFormat(
  roundId: string,
  format: RoundFormat,
): Promise<ChangeRoundsResult> {
  try {
    const { error } = await supabase.rpc("change_round_format", {
      p_round_id: roundId,
      p_solve_format: format,
    });
    if (!error) return { ok: true };
    return failFrom(error.message ?? "", CHANGE_FAILED_MESSAGE);
  } catch {
    return fail(CHANGE_FAILED_MESSAGE);
  }
}

export async function setRoundStatus(
  roundId: string,
  status: RoundStatus,
): Promise<ChangeRoundsResult> {
  try {
    const { error } = await supabase.rpc("set_round_status", {
      p_round_id: roundId,
      p_status: status,
    });
    if (!error) return { ok: true };
    return failFrom(error.message ?? "", CHANGE_FAILED_MESSAGE);
  } catch {
    return fail(CHANGE_FAILED_MESSAGE);
  }
}

export async function setRoundQualification(
  roundId: string,
  rule: QualifyRule,
): Promise<ChangeRoundsResult> {
  try {
    const { error } = await supabase.rpc("set_round_qualification", {
      p_round_id: roundId,
      p_method: rule.method,
      p_value: rule.value ?? undefined,
    });
    if (!error) return { ok: true };
    return failFrom(error.message ?? "", CHANGE_FAILED_MESSAGE);
  } catch {
    return fail(CHANGE_FAILED_MESSAGE);
  }
}

export async function removeRound(roundId: string): Promise<ChangeRoundsResult> {
  try {
    const { error } = await supabase.rpc("remove_round", { p_round_id: roundId });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already gone (someone else removed it): the person got what they wanted, the list reloads.
    if (text.includes("round_not_found")) return { ok: true };
    return failFrom(text, REMOVE_FAILED_MESSAGE);
  } catch {
    return fail(REMOVE_FAILED_MESSAGE);
  }
}
