import { useLocalSearchParams } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { FriendsVisitor } from "@/features/friends/friends-screen";
import { PersonFriendsScreen } from "@/features/friends/person-friends-screen";

// Every friend of one other person. The key makes a different person a fresh screen.
export default function TheirFriendsRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading } = useSession();
  const personId = typeof id === "string" ? id : "";
  if (!session) return <FriendsVisitor loading={isLoading} />;
  return <PersonFriendsScreen key={personId} personId={personId} myId={session.user.id} />;
}
