import { supabase } from "@/lib/supabase";

import { listCommunities, type CommunityListItem } from "./communities-api";

export type InvitedCommunity = { community: CommunityListItem; inviterName: string };

// Every community, sorted by what it is to one person. Each list is in the order of the database: by
// name.
export type SortedCommunities = {
  invitations: InvitedCommunity[];
  // They own it or are a member.
  yours: CommunityListItem[];
  others: CommunityListItem[];
  ownedIds: Set<string>;
  // They asked to join and have no answer yet.
  askedIds: Set<string>;
};

// The database function gives all communities but not what they are to this person, so their own rows are
// read next to it. Null when something could not be read.
export async function fetchCommunities(userId: string): Promise<SortedCommunities | null> {
  try {
    const [all, owned, own, invited] = await Promise.all([
      listCommunities(""),
      supabase.from("communities").select("id").eq("owner_id", userId),
      supabase.from("community_members").select("community_id, status").eq("user_id", userId),
      supabase
        .from("community_invitations")
        .select("community_id, inviter_id")
        .eq("invitee_id", userId)
        .eq("status", "pending"),
    ]);
    if (!all.ok || owned.error || own.error || invited.error) return null;

    const inviterIds = [...new Set(invited.data.map((row) => row.inviter_id))];
    const inviters =
      inviterIds.length === 0
        ? { data: [], error: null }
        : await supabase
            .from("profiles")
            .select("id, display_name")
            .in("id", inviterIds)
            .is("deleted_at", null);
    if (inviters.error) return null;

    const idsWith = (status: string) =>
      new Set(own.data.filter((row) => row.status === status).map((row) => row.community_id));
    const ownedIds = new Set(owned.data.map((row) => row.id));
    const memberIds = idsWith("member");
    const inviterOf = new Map(invited.data.map((row) => [row.community_id, row.inviter_id]));
    const nameOf = new Map(inviters.data.map((row) => [row.id, row.display_name]));

    const sorted: SortedCommunities = {
      invitations: [],
      yours: [],
      others: [],
      ownedIds,
      askedIds: idsWith("pending"),
    };
    for (const community of all.items) {
      const inviterId = inviterOf.get(community.id);
      if (ownedIds.has(community.id) || memberIds.has(community.id)) {
        sorted.yours.push(community);
      } else if (inviterId !== undefined) {
        const inviterName = nameOf.get(inviterId) || "Someone";
        sorted.invitations.push({ community, inviterName });
      } else {
        sorted.others.push(community);
      }
    }
    return sorted;
  } catch {
    return null;
  }
}
