import { useEffect } from "react";
import { AccessibilityInfo } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, NotAvailable } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { PrivatePage } from "@/features/sharing/private-page";

import { LiveCubemeet } from "./live/live-cubemeet";
import { MeetPage } from "./meet-page";
import { useCubemeetPage } from "./use-cubemeet-page";

// Until it is known whether someone is logged in.
export function MeetLoading() {
  return (
    <Page toolbar={<Toolbar onBack={() => goBackOr("/cubemeets")} />}>
      <LoadingRows label="Loading this Cubemeet" />
    </Page>
  );
}

// The page of a Cubemeet (route `/cubemeet?id=`). While it is live the rounds are the page
// (`LiveCubemeet`); before and after it says what it is, who is in it and who won (`MeetPage`). With
// `eventCode` the rounds of that event open, also before the start and after the end.
export function CubemeetScreen({
  cubemeetId,
  justCreated,
  eventCode,
  roundId,
  opens = null,
}: {
  cubemeetId: string;
  justCreated: boolean;
  eventCode: string | null;
  roundId: string | null;
  // What opens by itself, from Home: your times, or the list of who goes on.
  opens?: "me" | "advance" | null;
}) {
  const { state, outOfDate, refresh, retry } = useCubemeetPage(cubemeetId);
  useRefreshOnReturn(refresh);

  useEffect(() => {
    if (justCreated) AccessibilityInfo.announceForAccessibility("Cubemeet created");
  }, [justCreated]);

  const back = () =>
    goBackOr(
      eventCode === null ? "/cubemeets" : { pathname: "/cubemeet", params: { id: cubemeetId } },
    );

  if (state.kind === "notFound" && state.closed) {
    return <PrivatePage {...state.closed} onBack={back} onRefresh={refresh} />;
  }
  if (state.kind !== "ready") {
    return (
      <Page toolbar={<Toolbar onBack={back} />}>
        {state.kind === "loading" ? <LoadingRows label="Loading this Cubemeet" /> : null}
        {state.kind === "error" ? (
          <ErrorBlock title={"Couldn\u2019t load this Cubemeet"} onRetry={retry} />
        ) : null}
        {state.kind === "notFound" ? <NotAvailable onBack={() => goBackOr("/cubemeets")} /> : null}
      </Page>
    );
  }

  if (state.cubemeet.status === "ongoing" || eventCode !== null) {
    return (
      <LiveCubemeet
        page={state}
        start={eventCode === null ? null : { eventCode, roundId, opens }}
        outOfDate={outOfDate}
        onRefresh={refresh}
        onBack={back}
      />
    );
  }
  return (
    <MeetPage
      page={state}
      justCreated={justCreated}
      outOfDate={outOfDate}
      onRefresh={refresh}
      onBack={back}
    />
  );
}
