import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/auth-provider";
import { InvitePeopleScreen } from "@/features/communities/invite-people-screen";

// The Invite people screen of a community (owner only). The community id is in `?id=`. The key
// makes a different community a fresh screen.
export default function InvitePeopleRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;
  const communityId = typeof id === "string" ? id : "";

  // Without a session there is nothing to show, and the reads need a logged-in user.
  useEffect(() => {
    if (!signedOut) return;
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace("/profile");
    }
  }, [signedOut]);

  if (isLoading || !session) return null;

  return (
    <InvitePeopleScreen key={communityId} communityId={communityId} userId={session.user.id} />
  );
}
