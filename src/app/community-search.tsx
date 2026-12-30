import { useRequireSession } from "@/features/auth/use-require-session";
import { CommunitySearchScreen } from "@/features/communities/community-search-screen";

export default function CommunitySearchRoute() {
  const userId = useRequireSession();
  return userId ? <CommunitySearchScreen key={userId} userId={userId} /> : null;
}
