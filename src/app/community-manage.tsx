import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityManageScreen } from "@/features/communities/community-manage-screen";

// The community id is in `?id=`.
export default function CommunityManageScreenRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <CommunityManageScreen key={id} communityId={id ?? ""} userId={userId} /> : null;
}
