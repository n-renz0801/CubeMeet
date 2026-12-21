import { useSession } from "@/features/auth/auth-provider";
import { CommunitiesList } from "@/features/communities/communities-list";

export default function CommunitiesScreen() {
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  const { session } = useSession();
  return <CommunitiesList key={session?.user.id ?? "signed-out"} />;
}
