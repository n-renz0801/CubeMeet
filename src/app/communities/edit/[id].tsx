import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { EditCommunity } from "@/features/communities/community-edit";

export default function EditCommunityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <EditCommunity communityId={id ?? ""} userId={userId} /> : null;
}
