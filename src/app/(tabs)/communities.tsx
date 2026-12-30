import { useSession } from "@/features/auth/auth-provider";
import { CommunitiesScreen, CommunitiesVisitor } from "@/features/communities/communities-screen";

export default function CommunitiesRoute() {
  const { session, isLoading } = useSession();
  // A new key rebuilds the screen, so nothing loaded for one account is shown to another.
  if (session) return <CommunitiesScreen key={session.user.id} userId={session.user.id} />;
  return <CommunitiesVisitor loading={isLoading} />;
}
