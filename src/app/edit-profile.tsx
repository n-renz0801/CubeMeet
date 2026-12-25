import { Redirect } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { EditProfile } from "@/features/auth/edit-profile";

export default function EditProfileScreen() {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  // Only a signed-in person has a profile to edit.
  if (!session) return <Redirect href="/" />;

  return <EditProfile userId={session.user.id} />;
}
