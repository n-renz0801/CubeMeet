import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityMembersScreen } from "@/features/communities/community-members-screen";

// The community id is in `?id=`.
export default function CommunityMembersScreenRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <CommunityMembersScreen key={id} communityId={id ?? ""} userId={userId} /> : null;
}
