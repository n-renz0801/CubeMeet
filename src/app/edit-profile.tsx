import { Redirect } from "expo-router";
import { View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { useSession } from "@/features/auth/auth-provider";
import { EditProfile } from "@/features/auth/edit-profile";

export default function EditProfileScreen() {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  // Only a signed-in person has a profile to edit.
  if (!session) return <Redirect href="/" />;

  return (
    <View className="flex-1 bg-surface">
      <BackHeader title="Edit profile" />
      <EditProfile userId={session.user.id} />
    </View>
  );
}
