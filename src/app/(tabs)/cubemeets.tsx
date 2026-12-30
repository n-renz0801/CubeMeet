import { useSession } from "@/features/auth/auth-provider";
import { CubemeetsScreen } from "@/features/cubemeets/cubemeets-screen";

export default function CubemeetsRoute() {
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  const { session } = useSession();
  return <CubemeetsScreen key={session?.user.id ?? "signed-out"} />;
}
