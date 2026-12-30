import { router } from "expo-router";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";

import { CommunityForm } from "./community-form";
import { useCommunityPage } from "./use-community-page";

// Edit community: shows the form with the current values to its owner. The database checks ownership
// again when they save.
export function EditCommunity({ communityId, userId }: { communityId: string; userId: string }) {
  const { state, retry } = useCommunityPage(communityId, userId);
  const back = () => goBackOr({ pathname: "/communities/[id]", params: { id: communityId } });

  if (state.kind === "ready" && state.detail.relation === "owner") {
    return <CommunityForm community={state.detail} />;
  }

  return (
    <Page toolbar={<Toolbar title="Edit community" onClose={back} />}>
      {state.kind === "loading" ? (
        <LoadingRows label="Loading this community" rows={2} />
      ) : state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load this community"} onRetry={retry} />
      ) : (
        <NotAvailable
          onBack={() => router.dismissTo("/communities")}
          backLabel="Back to Communities"
        />
      )}
    </Page>
  );
}
