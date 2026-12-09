import { supabase } from "@/lib/supabase";

export type FriendCounts = {
  // Accepted friendships, in either direction.
  friends: number;
  // Pending requests that other people sent to you (the "n new" pill on the Profile tab).
  incoming: number;
};

// Counts the person's friends and incoming requests with two head-only count queries (no rows are
// downloaded). Row level security already limits pending rows to the two people involved.
// Returns null when either query fails, so the screen can show a dash instead of a wrong number.
export async function fetchFriendCounts(userId: string): Promise<FriendCounts | null> {
  const [friends, incoming] = await Promise.all([
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("status", "accepted")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("addressee_id", userId),
  ]);

  if (friends.error || incoming.error || friends.count === null || incoming.count === null) {
    return null;
  }
  return { friends: friends.count, incoming: incoming.count };
}
