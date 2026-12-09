import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";

import { loadCommunityDetail } from "./community-detail-api";
import { loadPendingInvitations } from "./community-invitations-api";
import { loadCommunityPeople } from "./community-people-api";

// Who is already in, asked to join, or was invited (ids of people).
export type InviteSets = {
  memberIds: string[];
  requestIds: string[];
  invitedIds: string[];
};

export type InviteData = InviteSets & {
  communityName: string;
  isOwner: boolean;
  friends: Person[];
};

export type LoadInviteResult =
  { status: "ok"; data: InviteData } | { status: "not_found" } | { status: "error" };

export type LoadInviteSetsResult = { ok: true; sets: InviteSets } | { ok: false };

// Reads the three groups that decide the button on each row. Used for the first load and for a
// quiet reload after an action.
export async function loadInviteSets(communityId: string): Promise<LoadInviteSetsResult> {
  const [people, invitations] = await Promise.all([
    loadCommunityPeople(communityId),
    loadPendingInvitations(communityId),
  ]);
  if (!people.ok || !invitations.ok) return { ok: false };
  return {
    ok: true,
    sets: {
      memberIds: people.people.members.map((person) => person.userId),
      requestIds: people.people.requests.map((person) => person.userId),
      invitedIds: invitations.invited.map((person) => person.userId),
    },
  };
}

// Everything the Invite people screen needs: the community, the signed-in person's friends and
// the three groups.
export async function loadInviteData(
  communityId: string,
  userId: string,
): Promise<LoadInviteResult> {
  const [detail, overview, sets] = await Promise.all([
    loadCommunityDetail(communityId, userId),
    fetchFriendsOverview(userId),
    loadInviteSets(communityId),
  ]);
  if (detail.status === "not_found") return { status: "not_found" };
  if (detail.status !== "ok" || !overview || !sets.ok) return { status: "error" };
  return {
    status: "ok",
    data: {
      communityName: detail.detail.name,
      isOwner: detail.detail.relation === "owner",
      friends: overview.friends,
      ...sets.sets,
    },
  };
}
