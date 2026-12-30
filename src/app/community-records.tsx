import { useLocalSearchParams } from "expo-router";

import { goBackOr, Screen } from "@/components/ui/screen";
import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityRecords } from "@/features/records/community-records";

// The community id is in `?id=`. Still the older look: 7.9 replaces it in step R9b.
export default function CommunityRecordsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const communityId = id ?? "";
  if (!useRequireSession()) return null;
  return (
    <Screen
      title="Records"
      onBack={() => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } })}
    >
      <CommunityRecords key={communityId} communityId={communityId} reloadKey={0} />
    </Screen>
  );
}
