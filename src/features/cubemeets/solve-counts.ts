import { supabase } from "@/lib/supabase";

// How many solves a person has in each event of a Cubemeet, so a question can say what is deleted.
// Null when they could not be counted.
export async function countSolvesOf(
  cubemeetId: string,
  profileId: string,
): Promise<Map<string, number> | null> {
  try {
    const rounds = await supabase
      .from("cubemeet_rounds")
      .select("id, event_code")
      .eq("cubemeet_id", cubemeetId);
    if (rounds.error || !rounds.data) return null;
    const eventOf = new Map(rounds.data.map((round) => [round.id, round.event_code]));
    const solves = await supabase
      .from("cubemeet_solves")
      .select("round_id")
      .eq("profile_id", profileId)
      .in("round_id", [...eventOf.keys()]);
    if (solves.error || !solves.data) return null;
    const counts = new Map<string, number>();
    for (const { round_id } of solves.data) {
      const code = eventOf.get(round_id);
      if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    return counts;
  } catch {
    return null;
  }
}

// "Their 14 solves here are deleted too.", or null without solves.
export function solvesLost(
  counts: Map<string, number> | null,
  codes: string[] | null,
  where: "here" | "there",
): string | null {
  if (counts === null) return "Their solves " + where + " are deleted too.";
  let total = 0;
  for (const [code, count] of counts) if (codes === null || codes.includes(code)) total += count;
  if (total === 0) return null;
  return total === 1
    ? "Their solve " + where + " is deleted too."
    : "Their " + total + " solves " + where + " are deleted too.";
}
