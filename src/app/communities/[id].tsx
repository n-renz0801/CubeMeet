import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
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

  return (
    <View className="flex-1 bg-surface">
      <BackHeader />
      <CommunityDetailView
        communityId={typeof id === "string" ? id : ""}
        userId={session.user.id}
      />
    </View>
  );
}
