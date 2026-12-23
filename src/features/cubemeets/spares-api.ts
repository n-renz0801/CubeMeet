import { supabase } from "@/lib/supabase";

// How many spare scrambles a round is planned to have.
export const DEFAULT_SPARES = 2;
export const MAX_SPARES = 5;

export async function fetchSpareCounts(
  cubemeetId: string,
): Promise<{ ok: true; byRound: Map<string, number> } | { ok: false }> {
  try {
    const { data, error } = await supabase
      .from("cubemeet_rounds")
      .select("id, spare_count")
      .eq("cubemeet_id", cubemeetId);
    if (error || !data) return { ok: false };
    return { ok: true, byRound: new Map(data.map((row) => [row.id, row.spare_count])) };
  } catch {
    return { ok: false };
  }
}

export async function fetchRoundSpares(roundId: string): Promise<number> {
  try {
    const { data } = await supabase
      .from("cubemeet_rounds")
      .select("spare_count")
      .eq("id", roundId)
      .maybeSingle();
    return data?.spare_count ?? DEFAULT_SPARES;
  } catch {
    return DEFAULT_SPARES;
  }
}
