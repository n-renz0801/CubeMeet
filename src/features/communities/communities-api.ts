import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

// One row of the Communities list, as returned by the `list_communities` database function.
// `first_members` holds at most two display names (the owner first). `member_count` counts only
// members, never pending requests.
export type CommunityListItem =
  Database["public"]["Functions"]["list_communities"]["Returns"][number];

export type MembershipType = "open" | "approval";

// The column is plain text in the database; anything that is not "approval" is treated as open.
export function membershipTypeOf(item: Pick<CommunityListItem, "membership_type">): MembershipType {
  return item.membership_type === "approval" ? "approval" : "open";
}

// "48 members".
export function membersText(count: number): string {
  return count.toLocaleString("en-US") + (count === 1 ? " member" : " members");
}

export type ListCommunitiesResult = { ok: true; items: CommunityListItem[] } | { ok: false };

// Loads every community, ordered by name. A blank search returns all of them; otherwise the
// text is matched against the community name only (the database ignores case and treats % and _
// as plain characters).
export async function listCommunities(search: string): Promise<ListCommunitiesResult> {
  const trimmed = search.trim();
  const { data, error } = await supabase.rpc("list_communities", {
    p_search: trimmed === "" ? undefined : trimmed,
  });

  if (error || !data) {
    return { ok: false };
  }
  return { ok: true, items: data };
}
