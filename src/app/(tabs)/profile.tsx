import { View } from "react-native";

import { ScreenHeader } from "@/components/ui/screen-header";
import { useSession } from "@/features/auth/auth-provider";
import { SignedInProfile } from "@/features/auth/signed-in-profile";
import { SignedOutProfile } from "@/features/auth/signed-out-profile";

export default function ProfileScreen() {
  const { session, isLoading } = useSession();

  return (
    <View className="flex-1 bg-white">
      <ScreenHeader title="Profile" showSettings={!isLoading && Boolean(session)} />
      {isLoading ? null : session ? (
        <SignedInProfile userId={session.user.id} />
      ) : (
        <SignedOutProfile />
      )}
    </View>
  );
}
