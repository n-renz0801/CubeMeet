import { supabase } from "@/lib/supabase";

import { listCommunities, type CommunityListItem } from "./communities-api";

export type MyCommunitiesResult = { ok: true; items: CommunityListItem[] } | { ok: false };

// The communities the person is a member of (pending requests do not count), sorted by name.
// `list_communities` has no "mine" filter, so this reads the person's member rows first and then
// keeps those communities from the full list (which also gives the member counts). That loads
// every community, which is fine for now; a dedicated database function can replace it later.
export async function fetchMyCommunities(userId: string): Promise<MyCommunitiesResult> {
  const { data, error } = await supabase
    .from("community_members")
    .select("community_id")
    .eq("user_id", userId)
    .eq("status", "member");

  if (error || !data) {
    return { ok: false };
  }
  if (data.length === 0) {
    return { ok: true, items: [] };
  }

  const all = await listCommunities("");
  if (!all.ok) {
    return { ok: false };
  }

  const mine = new Set(data.map((row) => row.community_id));
  const items = all.items
    .filter((item) => mine.has(item.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ok: true, items };
}
