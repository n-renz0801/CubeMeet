import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { useSession } from "@/features/auth/auth-provider";
import { PersonProfile, PersonVisitor } from "@/features/profile/person-profile";

// Another person's profile. The key makes a different person a fresh screen.
export default function UserRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isLoading } = useSession();
  const personId = typeof id === "string" ? id : "";
  if (session) return <PersonProfile key={personId} personId={personId} myId={session.user.id} />;
  return isLoading ? <View className="flex-1 bg-card" /> : <PersonVisitor />;
}
