import { supabase } from "@/lib/supabase";

// The results of one round (Phase 8 slice 8c). The database computes them from the solves
// (`list_round_results`) and returns them already in order.

export type Attempt = {
  attempt: number;
  kind: "time" | "dnf" | "dns";
  penalty: "none" | "plus2";
  // Final time in hundredths (penalty included), null for DNF and DNS.
  cs: number | null;
  // False for an extra attempt kept after the format changed.
  counted: boolean;
};

export type ResultRow = {
  profileId: string;
  name: string;
  avatarPath: string | null;
  attempts: Attempt[];
  required: number;
  singleCs: number | null;
  averageCs: number | null;
  // Null while the result is incomplete.
  averageKind: "time" | "dnf" | null;
  rank: number | null;
};

export type RoundResults = { ok: true; rows: ResultRow[] } | { ok: false };

export async function fetchRoundResults(roundId: string): Promise<RoundResults> {
  try {
    const { data, error } = await supabase.rpc("list_round_results", { p_round_id: roundId });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      // The generated types mark every column as non-null, but several can be null.
      rows: data.map((row) => ({
        profileId: row.profile_id,
        name: row.display_name,
        avatarPath: row.avatar_path as string | null,
        attempts: (row.attempts ?? []) as unknown as Attempt[],
        required: row.required,
        singleCs: row.single_cs as number | null,
        averageCs: row.average_cs as number | null,
        averageKind: row.average_kind as "time" | "dnf" | null,
        rank: row.result_rank as number | null,
      })),
    };
  } catch {
    return { ok: false };
  }
}

// 1234 -> "12.34", 6534 -> "1:05.34". From 10 minutes the WCA uses whole seconds.
export function formatTime(cs: number): string {
  const totalSeconds = Math.floor(cs / 100);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  const two = (value: number) => String(value).padStart(2, "0");
  const hundredths = cs >= 60000 ? "" : "." + two(cs % 100);
  if (hours > 0) return hours + ":" + two(minutes) + ":" + two(seconds) + hundredths;
  if (minutes > 0) return minutes + ":" + two(seconds) + hundredths;
  return seconds + hundredths;
}

// The result that decides the rank, as it is shown big: the average or mean when the format has
// one, else the best single. A dash while the average is not complete, empty before the first
// attempt.
export function resultText(row: ResultRow, averaged = row.averageKind !== null): string {
  const counted = row.attempts.filter((item) => item.counted);
  if (counted.length === 0) return "";
  if (averaged) {
    if (row.averageKind === "dnf") return "DNF";
    return row.averageCs === null ? "\u2013" : formatTime(row.averageCs);
  }
  if (row.singleCs !== null) return formatTime(row.singleCs);
  return counted.some((item) => item.kind === "dnf") ? "DNF" : "DNS";
}

export function attemptText(item: Attempt): string {
  if (item.kind === "dnf") return "DNF";
  if (item.kind === "dns") return "DNS";
  if (item.cs === null) return "";
  return formatTime(item.cs) + (item.penalty === "plus2" ? "+" : "");
}

// The attempts that count, in order.
export function countedOf(row: ResultRow): Attempt[] {
  return row.attempts
    .filter((item) => item.counted)
    .sort((one, other) => one.attempt - other.attempt);
}

export function isDone(row: ResultRow): boolean {
  return countedOf(row).length >= row.required;
}

// The best and the worst of an average of 5, which do not count towards it. Empty until all five are
// in, and for every other format. DNF and DNS are the worst; of two equal ones the first is dropped
// as the best and the last as the worst.
export function droppedOf(row: ResultRow, dropsTwo: boolean): Set<number> {
  const counted = countedOf(row);
  if (!dropsTwo || counted.length < row.required) return new Set();
  const order = [...counted].sort(
    (one, other) => (one.cs ?? Infinity) - (other.cs ?? Infinity) || one.attempt - other.attempt,
  );
  return new Set([order[0].attempt, order[order.length - 1].attempt]);
}

// A mark next to a time (`list_round_records`): a personal best, or a community record.
export type RecordMark = "personal" | "community";
// By solve number; the average is under "average".
export type RecordMarks = Map<number | "average", RecordMark>;

// The marks of a round by person. Empty when they cannot be read: the times matter more.
export async function fetchRoundRecords(roundId: string): Promise<Map<string, RecordMarks>> {
  const byPerson = new Map<string, RecordMarks>();
  try {
    const { data, error } = await supabase.rpc("list_round_records", { p_round_id: roundId });
    if (error || !data) return byPerson;
    for (const row of data) {
      const marks: RecordMarks = byPerson.get(row.profile_id) ?? new Map();
      const attempt = row.attempt_number as number | null;
      marks.set(attempt ?? "average", row.mark === "community" ? "community" : "personal");
      byPerson.set(row.profile_id, marks);
    }
  } catch {
    // Without marks.
  }
  return byPerson;
}

// The rounds in which this person still has a solve to do. A finished one (`live: false`) only counts
// for someone who joined the event after its next round had started.
export async function fetchMyOpenRounds(
  rounds: { id: string; attempts: number; live: boolean }[],
  profileId: string,
): Promise<Set<string>> {
  const open = new Set<string>();
  if (rounds.length === 0) return open;
  try {
    const ids = rounds.map((round) => round.id);
    const [entries, solves] = await Promise.all([
      supabase
        .from("cubemeet_round_entries")
        .select("round_id, source")
        .eq("profile_id", profileId)
        .in("round_id", ids),
      supabase
        .from("cubemeet_solves")
        .select("round_id, attempt_number")
        .eq("profile_id", profileId)
        .in("round_id", ids),
    ]);
    if (entries.error || solves.error) return open;
    for (const { round_id, source } of entries.data) {
      const round = rounds.find((item) => item.id === round_id);
      if (round === undefined || (!round.live && source !== "late")) continue;
      const { attempts } = round;
      const done = solves.data.filter(
        (solve) => solve.round_id === round_id && solve.attempt_number <= attempts,
      ).length;
      if (done < attempts) open.add(round_id);
    }
  } catch {
    // Without the squares.
  }
  return open;
}
