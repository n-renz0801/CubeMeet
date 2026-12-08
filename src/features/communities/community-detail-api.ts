import { supabase } from "@/lib/supabase";

import { membershipTypeOf, type MembershipType } from "./communities-api";

// How the signed-in person relates to one community. It decides the button on the detail screen.
export type CommunityRelation = "owner" | "member" | "pending" | "none";

export type CommunityDetail = {
  id: string;
  name: string;
  description: string | null;
  // Who owns the community (the Members group lists the owner first).
  ownerId: string;
  membershipType: MembershipType;
  // Members only (the owner included), never pending requests.
  memberCount: number;
  // At most two display names, the earliest members first (the owner joins first).
  firstMembers: string[];
  // Profile picture paths of the same people, in the same order (null where there is no picture).
  firstAvatars: (string | null)[];
  relation: CommunityRelation;
};

export type LoadCommunityDetailResult =
  { status: "ok"; detail: CommunityDetail } | { status: "not_found" } | { status: "error" };

export const DETAIL_FAILED_MESSAGE =
  "Couldn\u2019t load this community. Check your connection and try again.";

// A malformed id would make the database refuse the query, so it is treated as not found.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The embedded `profiles` value is one object (or null when the account is deleted and the
// policy hides the row). Arrays are accepted too, so a change in the generated shape cannot crash.
function profileFieldOf(profile: unknown, field: "display_name" | "avatar_path"): string | null {
  const one = Array.isArray(profile) ? profile[0] : profile;
  if (one && typeof one === "object" && field in one) {
    const value = (one as Record<string, unknown>)[field];
    return typeof value === "string" ? value : null;
  }
  return null;
}

// Reads one community with four small queries. No new database function is needed: the
// `communities` and `community_members` tables have a read policy for logged-in users.
export async function loadCommunityDetail(
  communityId: string,
  userId: string,
): Promise<LoadCommunityDetailResult> {
  if (!UUID_PATTERN.test(communityId)) {
    return { status: "not_found" };
  }

  try {
    const [community, count, firstRows, own] = await Promise.all([
      supabase
        .from("communities")
        .select("id, name, description, membership_type, owner_id")
        .eq("id", communityId)
        .maybeSingle(),
      supabase
        .from("community_members")
        .select("user_id", { count: "exact", head: true })
        .eq("community_id", communityId)
        .eq("status", "member"),
      supabase
        .from("community_members")
        .select("user_id, profiles(display_name, avatar_path)")
        .eq("community_id", communityId)
        .eq("status", "member")
        .order("created_at", { ascending: true })
        .limit(2),
      supabase
        .from("community_members")
        .select("status")
        .eq("community_id", communityId)
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    if (community.error || count.error || firstRows.error || own.error) {
      return { status: "error" };
    }
    if (!community.data) {
      return { status: "not_found" };
    }

    // Names and picture paths are kept together, so they stay in the same order and a person
    // with no profile (deleted account) is skipped from both.
    const firstPeople = (firstRows.data ?? [])
      .map((row) => ({
        name: profileFieldOf(row.profiles, "display_name"),
        avatarPath: profileFieldOf(row.profiles, "avatar_path"),
      }))
      .filter((person): person is { name: string; avatarPath: string | null } => {
        return person.name !== null;
      });
    const firstMembers = firstPeople.map((person) => person.name);
    const firstAvatars = firstPeople.map((person) => person.avatarPath);

    let relation: CommunityRelation = "none";
    if (community.data.owner_id === userId) {
      relation = "owner";
    } else if (own.data?.status === "member") {
      relation = "member";
    } else if (own.data?.status === "pending") {
      relation = "pending";
    }

    return {
      status: "ok",
      detail: {
        id: community.data.id,
        name: community.data.name,
        description: community.data.description,
        ownerId: community.data.owner_id,
        membershipType: membershipTypeOf({ membership_type: community.data.membership_type }),
        memberCount: count.count ?? 0,
        firstMembers,
        firstAvatars,
        relation,
      },
    };
  } catch {
    return { status: "error" };
  }
}
