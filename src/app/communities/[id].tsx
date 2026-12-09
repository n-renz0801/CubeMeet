import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/auth-provider";
import { CommunityDetailView } from "@/features/communities/community-detail";

export default function CommunityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  // Same rule as the Settings screen: without a session there is nothing to show, and the
  // reads need a logged-in user.
  useEffect(() => {
    if (!signedOut) return;
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace("/profile");
    }
  }, [signedOut]);

  if (isLoading || !session) return null;

  // The page draws its own gradient header (slice 3e), so there is no BackHeader here.
  return (
    <CommunityDetailView
      communityId={typeof id === "string" ? id : ""}
      userId={session.user.id}
    />
  );
}
