import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/auth-provider";
import { EditCommunity } from "@/features/communities/community-edit";

export default function EditCommunityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  // Same rule as the detail screen.
  useEffect(() => {
    if (!signedOut) return;
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace("/profile");
    }
  }, [signedOut]);

  if (isLoading || !session) return null;

  // The screen draws its own gradient header (slice 3e), so there is no BackHeader here.
  return (
    <EditCommunity communityId={typeof id === "string" ? id : ""} userId={session.user.id} />
  );
}
