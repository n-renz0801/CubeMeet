import type { Face } from "@/features/cubemeets/faces";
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

// A pending offer of ownership addressed to the signed-in person (a member or not).
export type CommunityTransfer = {
  // The current owner's display name ("Someone" when the account is deleted).
  fromName: string;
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
  // At most five people, the earliest members first (the owner joins first).
  faces: Face[];
  // The names of the people who asked to join, the longest waiting first. Only the owner gets them.
  requests: string[];
  relation: CommunityRelation;
  // The person's own pending invitation, or null. It replaces the Join or Request button.
  invitation: CommunityInvitation | null;
  // The person's own pending ownership offer, or null. When it exists, its card is shown and the
  // invitation card is not.
  transfer: CommunityTransfer | null;
};

export type LoadCommunityDetailResult =
  { status: "ok"; detail: CommunityDetail } | { status: "not_found" } | { status: "error" };

// A malformed id would make the database refuse the query, so it is treated as not found.
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// One person's name and picture path. A deleted account gives no row (data is null).
function loadPerson(userId: string) {
  return supabase
    .from("profiles")
    .select("display_name, avatar_path")
    .eq("id", userId)
    .is("deleted_at", null)
    .maybeSingle();
}

// Reads one community with six small queries (plus up to three for the people named on the page).
// No new database function is needed: the `communities` and `community_members` tables have a
// read policy for logged-in users, and a person can read their own invitation and transfer.
export async function loadCommunityDetail(
  communityId: string,
  userId: string,
): Promise<LoadCommunityDetailResult> {
  if (!UUID_PATTERN.test(communityId)) {
    return { status: "not_found" };
  }

  try {
    const [community, count, firstRows, own, invite, offer] = await Promise.all([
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
        .limit(5),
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
      // At most one pending transfer per community (a unique index in the database).
      supabase
        .from("community_ownership_transfers")
        .select("from_user_id")
        .eq("community_id", communityId)
        .eq("to_user_id", userId)
        .eq("status", "pending")
        .maybeSingle(),
    ]);

    if (
      community.error ||
      count.error ||
      firstRows.error ||
      own.error ||
      invite.error ||
      offer.error
    ) {
      return { status: "error" };
    }
    if (!community.data) {
      return { status: "not_found" };
    }

    // A person with no profile (deleted account) is skipped.
    const faces = firstRows.data.flatMap((row): Face[] => {
      const name = profileFieldOf(row.profiles, "display_name");
      const avatarPath = profileFieldOf(row.profiles, "avatar_path");
      return name === null ? [] : [{ id: row.user_id, name, avatarPath }];
    });

    let relation: CommunityRelation = "none";
    if (community.data.owner_id === userId) {
      relation = "owner";
    } else if (own.data?.status === "member") {
      relation = "member";
    } else if (own.data?.status === "pending") {
      relation = "pending";
    }

    // The invitation matters only to someone who is not in the community yet. (When a person
    // joins, the database closes the invitation, so this is a safety check.) The ownership offer
    // matters to anyone who is not the owner already.
    const inviteRow = relation === "none" || relation === "pending" ? invite.data : null;
    const offerRow = relation === "owner" ? null : offer.data;

    const [inviter, sender, waiting] = await Promise.all([
      inviteRow ? loadPerson(inviteRow.inviter_id) : null,
      offerRow ? loadPerson(offerRow.from_user_id) : null,
      relation === "owner"
        ? supabase
            .from("community_members")
            .select("profiles(display_name)")
            .eq("community_id", communityId)
            .eq("status", "pending")
            .order("created_at", { ascending: true })
        : null,
    ]);
    if (inviter?.error || sender?.error || waiting?.error) {
      return { status: "error" };
    }
    const requests = (waiting?.data ?? []).flatMap(
      (row) => profileFieldOf(row.profiles, "display_name") ?? [],
    );

    const invitation: CommunityInvitation | null = inviteRow
      ? {
          inviterName: inviter?.data?.display_name || "Someone",
          inviterAvatarPath: inviter?.data?.avatar_path ?? null,
          createdAt: inviteRow.created_at,
        }
      : null;
    const transfer: CommunityTransfer | null = offerRow
      ? { fromName: sender?.data?.display_name || "Someone" }
      : null;

    return {
      status: "ok",
      detail: {
        id: community.data.id,
        name: community.data.name,
        description: community.data.description,
        ownerId: community.data.owner_id,
        membershipType: membershipTypeOf({ membership_type: community.data.membership_type }),
        memberCount: count.count ?? 0,
        faces,
        requests,
        relation,
        invitation,
        transfer,
      },
    };
  } catch {
    return { status: "error" };
  }
}
