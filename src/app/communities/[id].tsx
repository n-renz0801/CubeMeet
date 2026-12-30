import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityPage } from "@/features/communities/community-page";

export default function CommunityRoute() {
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const userId = useRequireSession();
  return userId ? (
    <CommunityPage key={id} communityId={id ?? ""} userId={userId} justCreated={created === "1"} />
  ) : null;
}
