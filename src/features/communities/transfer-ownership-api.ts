import { fetchFriendsOverview, type Person } from "@/features/friends/friends-list-api";

import { loadCommunityDetail } from "./community-detail-api";

export type TransferPickerData = {
  communityName: string;
  isOwner: boolean;
  friends: Person[];
};

export type LoadTransferPickerResult =
  { status: "ok"; data: TransferPickerData } | { status: "not_found" } | { status: "error" };

// Everything the transfer picker needs: the community (its name, and whether the signed-in person
// owns it) and the signed-in person's friends.
export async function loadTransferPickerData(
  communityId: string,
  userId: string,
): Promise<LoadTransferPickerResult> {
  const [detail, overview] = await Promise.all([
    loadCommunityDetail(communityId, userId),
    fetchFriendsOverview(userId),
  ]);
  if (detail.status === "not_found") return { status: "not_found" };
  if (detail.status !== "ok" || !overview) return { status: "error" };
  return {
    status: "ok",
    data: {
      communityName: detail.detail.name,
      isOwner: detail.detail.relation === "owner",
      friends: overview.friends,
    },
  };
}
