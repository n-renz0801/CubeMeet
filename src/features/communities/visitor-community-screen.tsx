import { useCallback } from "react";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { usePageLoad } from "@/features/cubemeets/page-load";
import { fetchPublicCommunity } from "@/features/sharing/share-api";

import { VisitorCommunityPage } from "./visitor-community-page";

// The page of a public community without an account, from a shared link.
export function VisitorCommunityScreen({ communityId }: { communityId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchPublicCommunity(communityId), [communityId]),
  );
  useRefreshOnReturn(refresh);
  const back = () => goBackOr("/communities");

  if (state.kind === "ready") {
    return (
      <VisitorCommunityPage
        community={state.community}
        outOfDate={outOfDate}
        onRefresh={refresh}
        onBack={back}
      />
    );
  }
  return (
    <Page toolbar={<Toolbar onBack={back} />}>
      {state.kind === "loading" ? <LoadingRows label="Loading this community" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load this community"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? (
        <NotAvailable onBack={back} backLabel="Back to Communities" />
      ) : null}
    </Page>
  );
}
