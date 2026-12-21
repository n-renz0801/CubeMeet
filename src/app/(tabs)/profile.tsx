import { View } from "react-native";

import { ScreenHeader } from "@/components/ui/screen-header";
import { useSession } from "@/features/auth/auth-provider";
import { SignedInProfile } from "@/features/auth/signed-in-profile";
import { SignedOutProfile } from "@/features/auth/signed-out-profile";

// Signed in: the screen draws its own gradient header (approved 9 Dec 2026). Signed out: the
// plain header stays. While the session loads nothing but the grey background shows.
export default function ProfileScreen() {
  const { session, isLoading } = useSession();

  if (session) {
    return <SignedInProfile key={session.user.id} userId={session.user.id} />;
  }

  return (
    <View className="flex-1 bg-white">
      {isLoading ? <View className="flex-1 bg-surface" /> : null}
      {isLoading ? null : (
        <>
          <ScreenHeader title="Profile" />
          <SignedOutProfile />
        </>
      )}
    </View>
  );
}
