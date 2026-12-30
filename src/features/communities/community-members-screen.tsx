import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";

import { useCommunityPeople } from "./community-people";
import { useCommunityPage } from "./use-community-page";

// Everyone in a community; the owner also answers requests, withdraws invitations and removes people.
// Still the older look: 7.11 replaces it in step R9b.
export function CommunityMembersScreen({
  communityId,
  userId,
}: {
  communityId: string;
  userId: string;
}) {
  const { state, outOfDate, reloads, refresh, retry } = useCommunityPage(communityId, userId);
  const pull = usePullRefresh(refresh);
  const people = useCommunityPeople({
    communityId,
    detail: state.kind === "ready" ? state.detail : null,
    reloadKey: reloads,
    onChanged: () => void refresh(),
  });
  const back = () => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } });

  if (state.kind !== "ready") {
    return (
      <Screen title="Members" onBack={back}>
        {state.kind === "loading" ? <RowSkeleton label="Loading members" /> : null}
        {state.kind === "error" ? <ErrorBlock onRetry={retry} /> : null}
        {state.kind === "notFound" ? (
          <NotAvailable onBack={back} backLabel="Back to Communities" />
        ) : null}
      </Screen>
    );
  }
  return (
    <Screen
      title={state.detail.name}
      onBack={back}
      outOfDate={outOfDate}
      {...pull}
      list={people.list}
    >
      {people.above}
      {people.dialogs}
    </Screen>
  );
}
