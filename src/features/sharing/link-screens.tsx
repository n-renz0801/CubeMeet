import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { VisitorCommunityPage } from "@/features/communities/visitor-community-page";
import { usePageLoad } from "@/features/cubemeets/page-load";
import { VisitorMeetPage } from "@/features/cubemeets/visitor-meet-page";

import { fetchLinkPreview, openShareLink } from "./share-api";

const back = () => goBackOr("/");

// While a link opens, and when it doesn't.
export function LinkState({
  kind,
  onRetry,
}: {
  kind: "loading" | "error" | "gone";
  onRetry?: () => void;
}) {
  return (
    <Page toolbar={<Toolbar onBack={back} />}>
      {kind === "loading" ? <LoadingRows label="Opening the link" /> : null}
      {kind === "error" && onRetry ? (
        <ErrorBlock title={"Couldn\u2019t open the link"} onRetry={onRetry} />
      ) : null}
      {kind === "gone" ? (
        <StateBlock art="search" title="This link no longer works" line="Ask for a new one." />
      ) : null}
    </Page>
  );
}

// Someone signed in goes on to the page itself; Back never returns to the link.
export function OpenLink({ code }: { code: string }) {
  const [state, setState] = useState<"loading" | "error" | "gone">("loading");

  useEffect(() => {
    if (state !== "loading") return;
    let active = true;
    void openShareLink(code).then((opened) => {
      if (!active) return;
      if (opened.kind !== "ready") setState(opened.kind);
      else if (opened.to.kind === "cubemeet") {
        router.replace({ pathname: "/cubemeet", params: { id: opened.to.id } });
      } else router.replace({ pathname: "/community", params: { id: opened.to.id } });
    });
    return () => {
      active = false;
    };
  }, [code, state]);

  return <LinkState kind={state} onRetry={() => setState("loading")} />;
}

// Without an account the link shows what it leads to. After logging in the person is back on the link,
// which then opens the page.
export function PreviewLink({ code }: { code: string }) {
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchLinkPreview(code), [code]),
  );
  useRefreshOnReturn(refresh);

  if (state.kind !== "ready") {
    return <LinkState kind={state.kind === "notFound" ? "gone" : state.kind} onRetry={retry} />;
  }
  const shared = { outOfDate, onRefresh: refresh, onBack: back };
  return state.cubemeet !== null ? (
    <VisitorMeetPage cubemeet={state.cubemeet} {...shared} />
  ) : (
    <VisitorCommunityPage community={state.community} {...shared} />
  );
}
