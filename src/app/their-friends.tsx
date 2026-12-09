import { useLocalSearchParams } from "expo-router";

import { PersonFriendsScreen } from "@/features/friends/person-friends-screen";

// The See all friends screen: every friend of ONE other person. The key makes a different person
// a fresh screen.
export default function TheirFriendsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = typeof id === "string" ? id : "";
  return <PersonFriendsScreen key={userId} userId={userId} />;
}
