import { useLocalSearchParams } from "expo-router";

import { OtherProfileScreen } from "@/features/friends/other-profile-screen";

// Another person's profile. The key makes a different person a fresh screen.
export default function UserRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = typeof id === "string" ? id : "";
  return <OtherProfileScreen key={userId} userId={userId} />;
}
