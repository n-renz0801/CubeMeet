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
