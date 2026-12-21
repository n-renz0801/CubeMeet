import { View } from "react-native";

import { useSession } from "@/features/auth/auth-provider";
import { SignedInProfile } from "@/features/auth/signed-in-profile";
import { SignedOutProfile } from "@/features/auth/signed-out-profile";

// Both views draw their own gradient header. While the session loads only the background shows.
export default function ProfileScreen() {
  const { session, isLoading } = useSession();

  if (session) {
    return <SignedInProfile key={session.user.id} userId={session.user.id} />;
  }

  if (isLoading) return <View className="flex-1 bg-surface" />;

  return <SignedOutProfile />;
}
