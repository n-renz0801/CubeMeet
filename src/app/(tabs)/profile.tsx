import { View } from "react-native";

import { PlaceholderScreen } from "@/components/ui/placeholder-screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { useSession } from "@/features/auth/auth-provider";
import { SignedOutProfile } from "@/features/auth/signed-out-profile";

export default function ProfileScreen() {
  const { session, isLoading } = useSession();

  if (session) {
    return (
      <PlaceholderScreen
        title="Profile"
        description="Your profile and settings will appear here. Coming in a later phase."
      />
    );
  }

  return (
    <View className="flex-1 bg-white">
      <ScreenHeader title="Profile" />
      {isLoading ? null : <SignedOutProfile />}
    </View>
  );
}
