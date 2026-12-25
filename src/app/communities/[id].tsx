import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityDetailView } from "@/features/communities/community-detail";

export default function CommunityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <CommunityDetailView key={id} communityId={id ?? ""} userId={userId} /> : null;
}
