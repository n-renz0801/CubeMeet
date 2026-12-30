import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityPage } from "@/features/communities/community-page";

export default function CommunityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <CommunityPage key={id} communityId={id ?? ""} userId={userId} /> : null;
}
