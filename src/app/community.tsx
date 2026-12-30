import { useLocalSearchParams } from "expo-router";

import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { useSession } from "@/features/auth/auth-provider";
import { CommunityPage } from "@/features/communities/community-page";
import { VisitorCommunityScreen } from "@/features/communities/visitor-community-screen";

// The address of a community in a shared link: `/community?id=`. Inside the app it is
// `/communities/[id]`, but a fixed web page can't have an id in its path.
export default function SharedCommunityRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { session, isLoading } = useSession();
  const id = typeof params.id === "string" ? params.id : "";

  if (isLoading) {
    return (
      <Page>
        <LoadingRows label="Loading this community" />
      </Page>
    );
  }
  return session === null ? (
    <VisitorCommunityScreen key={id} communityId={id} />
  ) : (
    <CommunityPage key={session.user.id + id} communityId={id} userId={session.user.id} />
  );
}
