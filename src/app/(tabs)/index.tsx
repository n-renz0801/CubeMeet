import { useSession } from "@/features/auth/auth-provider";
import { HomeScreen } from "@/features/home/home-screen";

export default function HomeRoute() {
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  const { session } = useSession();
  return <HomeScreen key={session?.user.id ?? "signed-out"} />;
}
