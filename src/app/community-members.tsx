import { useLocalSearchParams } from "expo-router";

import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunityMembersScreen } from "@/features/communities/community-members-screen";

// The community id is in `?id=`; `&invite=1` opens the sheet to invite people.
export default function CommunityMembersRoute() {
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const userId = useRequireSession();
  return userId ? (
    <CommunityMembersScreen
      key={id}
      communityId={id ?? ""}
      userId={userId}
      invite={invite === "1"}
    />
  ) : null;
}
