import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { TransferOwnershipScreen } from "@/features/communities/transfer-ownership-screen";

// Owner only; the screen itself says so to anyone else. The community id is in `?id=`. The key
// makes a different community a fresh screen.
export default function TransferOwnershipRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useRequireSession();
  const communityId = typeof id === "string" ? id : "";

  if (!userId) return null;
  return <TransferOwnershipScreen key={communityId} communityId={communityId} userId={userId} />;
}
