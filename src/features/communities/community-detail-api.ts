import { supabase } from "@/lib/supabase";

import { membershipTypeOf, type MembershipType } from "./communities-api";

// How the signed-in person relates to one community. It decides the button on the detail screen.
export type CommunityRelation = "owner" | "member" | "pending" | "none";

// A pending invitation addressed to the signed-in person (only read for a person who is neither
// the owner nor a member).
export type CommunityInvitation = {
  // The inviter's display name ("Someone" when the account is deleted).
  inviterName: string;
  inviterAvatarPath: string | null;
  // ISO time the invitation was sent.
  createdAt: string;
};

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
  // The person's own pending invitation, or null. It replaces the Join or Request button.
  invitation: CommunityInvitation | null;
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

// Reads one community with five small queries (plus one for the inviter when there is an
// invitation). No new database function is needed: the `communities` and `community_members`
// tables have a read policy for logged-in users, and a person can read their own invitation.
export async function loadCommunityDetail(
  communityId: string,
  userId: string,
): Promise<LoadCommunityDetailResult> {
  if (!UUID_PATTERN.test(communityId)) {
    return { status: "not_found" };
  }

  try {
    const [community, count, firstRows, own, invite] = await Promise.all([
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
      // At most one pending invitation per person and community (a unique index in the database).
      supabase
        .from("community_invitations")
        .select("inviter_id, created_at")
        .eq("community_id", communityId)
        .eq("invitee_id", userId)
        .eq("status", "pending")
        .maybeSingle(),
    ]);

    if (community.error || count.error || firstRows.error || own.error || invite.error) {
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

    // The invitation matters only to someone who is not in the community yet. (When a person
    // joins, the database closes the invitation, so this is a safety check.)
    let invitation: CommunityInvitation | null = null;
    if ((relation === "none" || relation === "pending") && invite.data) {
      const inviter = await supabase
        .from("profiles")
        .select("display_name, avatar_path")
        .eq("id", invite.data.inviter_id)
        .is("deleted_at", null)
        .maybeSingle();
      if (inviter.error) {
        return { status: "error" };
      }
      invitation = {
        inviterName: inviter.data?.display_name || "Someone",
        inviterAvatarPath: inviter.data?.avatar_path ?? null,
        createdAt: invite.data.created_at,
      };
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
        invitation,
      },
    };
  } catch {
    return { status: "error" };
  }
}
