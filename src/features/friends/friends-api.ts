import { supabase } from "@/lib/supabase";

// How many people asked to be your friend and wait for an answer (the "n new" pill on the Profile tab).
// No rows are downloaded. Null when it can't be read.
export async function fetchRequestCount(userId: string): Promise<number | null> {
  const { count, error } = await supabase
    .from("friendships")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending")
    .eq("addressee_id", userId);
  return error ? null : count;
}
