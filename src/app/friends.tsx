import { useLocalSearchParams } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { FriendsScreen, FriendsVisitor } from "@/features/friends/friends-screen";

export default function FriendsRoute() {
  const { find } = useLocalSearchParams<{ find?: string }>();
  const { session, isLoading } = useSession();
  if (!session) return <FriendsVisitor loading={isLoading} />;
  return <FriendsScreen key={session.user.id} userId={session.user.id} find={find === "1"} />;
}
