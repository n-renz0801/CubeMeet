import { useCallback } from "react";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";

import { usePageLoad } from "./page-load";
import { fetchPublicCubemeet } from "./public-cubemeet-api";
import { VisitorMeetPage } from "./visitor-meet-page";

// A public Cubemeet for someone without an account.
export function VisitorMeetScreen({ cubemeetId }: { cubemeetId: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchPublicCubemeet(cubemeetId), [cubemeetId]),
  );
  useRefreshOnReturn(refresh);
  const back = () => goBackOr("/cubemeets");

  if (state.kind === "ready") {
    return (
      <VisitorMeetPage
        cubemeet={state.cubemeet}
        outOfDate={outOfDate}
        onRefresh={refresh}
        onBack={back}
      />
    );
  }
  return (
    <Page toolbar={<Toolbar onBack={back} />}>
      {state.kind === "loading" ? <LoadingRows label="Loading this Cubemeet" /> : null}
      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load this Cubemeet"} onRetry={retry} />
      ) : null}
      {state.kind === "notFound" ? <NotAvailable onBack={back} /> : null}
    </Page>
  );
}
