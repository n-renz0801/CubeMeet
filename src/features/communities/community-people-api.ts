import type { RowPerson } from "@/types/person";
import type { PageLoad } from "@/features/cubemeets/page-load";
import { supabase } from "@/lib/supabase";

import { membershipTypeOf, type MembershipType } from "./communities-api";
import { UUID_PATTERN } from "./community-detail-api";
import { loadPendingInvitations } from "./community-invitations-api";

export type CommunityPeople = {
  name: string;
  ownerId: string;
  isOwner: boolean;
  membershipType: MembershipType;
  // People who asked to join, the longest waiting first.
  requests: RowPerson[];
  // People with an open invitation, the oldest first. Only the owner gets them.
  invited: RowPerson[];
  // The owner first, then everyone by name.
  members: RowPerson[];
};

// The embedded `profiles` value is one object, or null when the account is deleted and the
// policy hides the row. Arrays are accepted too, so a change in the generated shape cannot crash.
function profileOf(profile: unknown): Omit<RowPerson, "id"> | null {
  const one = Array.isArray(profile) ? profile[0] : profile;
  if (one && typeof one === "object" && "display_name" in one && "username" in one) {
    if (typeof one.display_name === "string" && typeof one.username === "string") {
      const avatarPath =
        "avatar_path" in one && typeof one.avatar_path === "string" ? one.avatar_path : null;
      return { name: one.display_name, username: one.username, avatarPath };
    }
  }
  return null;
}

// Everyone in a community. There is no paging (approved design); the hosted API max rows setting is
// believed to be 1000, so a community with more rows than that would show a cut-off list. People
// whose profile comes back null are skipped.
export async function fetchCommunityPeople(
  communityId: string,
  userId: string,
): Promise<PageLoad<CommunityPeople>> {
  if (!UUID_PATTERN.test(communityId)) return { kind: "notFound" };
  // Row level security gives the invitations to the owner; anyone else at most their own.
  const [community, people, invitations] = await Promise.all([
    supabase
      .from("communities")
      .select("name, owner_id, membership_type")
      .eq("id", communityId)
      .maybeSingle(),
    supabase
      .from("community_members")
      .select("user_id, status, profiles(display_name, username, avatar_path)")
      .eq("community_id", communityId)
      .in("status", ["member", "pending"])
      .order("created_at", { ascending: true }),
    loadPendingInvitations(communityId),
  ]);
  if (community.error || people.error || !invitations.ok) return { kind: "error" };
  if (!community.data) return { kind: "notFound" };

  const ownerId = community.data.owner_id;
  const isOwner = ownerId === userId;
  const requests: RowPerson[] = [];
  const members: RowPerson[] = [];
  for (const row of people.data) {
    const profile = profileOf(row.profiles);
    if (!profile) continue;
    (row.status === "pending" ? requests : members).push({ id: row.user_id, ...profile });
  }
  members.sort(
    (a, b) =>
      Number(b.id === ownerId) - Number(a.id === ownerId) ||
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );
  return {
    kind: "ready",
    name: community.data.name,
    ownerId,
    isOwner,
    membershipType: membershipTypeOf({ membership_type: community.data.membership_type }),
    requests,
    invited: isOwner ? invitations.invited : [],
    members,
  };
}

// Whether this person is in the community (its owner is a member too). Null when it could not be read.
export async function isCommunityMember(
  communityId: string,
  userId: string,
): Promise<boolean | null> {
  const { data, error } = await supabase
    .from("community_members")
    .select("status")
    .eq("community_id", communityId)
    .eq("user_id", userId)
    .maybeSingle();
  return error ? null : data?.status === "member";
}
