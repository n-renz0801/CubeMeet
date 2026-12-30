import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityRecordsScreen } from "@/features/records/community-records";

// The community id is in `?id=`.
export default function CommunityRecordsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  return userId ? <CommunityRecordsScreen key={id} communityId={id ?? ""} userId={userId} /> : null;
}
