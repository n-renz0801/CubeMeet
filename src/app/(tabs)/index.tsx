import { Redirect } from "expo-router";

import { useSession } from "@/features/auth/auth-provider";
import { hasLookedAround } from "@/features/auth/getting-in/looked-around";
import { HomeScreen } from "@/features/home/home-screen";

export default function HomeRoute() {
  const { session, isLoading } = useSession();
  // Without an account the first screen comes first, until "Look around" is chosen.
  if (!isLoading && !session && !hasLookedAround()) return <Redirect href="/welcome" />;
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  return <HomeScreen key={session?.user.id ?? "signed-out"} />;
}
