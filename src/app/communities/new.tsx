import { router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { useSession } from "@/features/auth/auth-provider";
import { CommunityForm } from "@/features/communities/community-form";

export default function NewCommunityScreen() {
  const { session, isLoading } = useSession();
  const signedOut = !isLoading && !session;

  // Same rule as the detail screen: creating a community needs a logged-in person.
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
      <BackHeader title="Create community" />
      <CommunityForm mode="create" />
    </View>
  );
}
