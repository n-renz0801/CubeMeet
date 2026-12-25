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
