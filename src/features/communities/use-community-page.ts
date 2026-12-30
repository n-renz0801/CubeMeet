import { useCallback, useEffect, useRef, useState } from "react";

import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { fetchPrivateCommunity, type PrivatePageInfo } from "@/features/sharing/private-api";

import { loadCommunityDetail, type CommunityDetail } from "./community-detail-api";

export type CommunityPageState =
  | { kind: "loading" }
  | { kind: "error" }
  // `closed`: it is there, but private, and this person has no link to it.
  | { kind: "notFound"; closed: PrivatePageInfo | null }
  | { kind: "ready"; detail: CommunityDetail };

// One community and what it is to the person. A failed quiet reload keeps what is on screen, marked as out
// of date. `reloads` goes up with every reload, for the parts that read by themselves.
export function useCommunityPage(communityId: string, userId: string) {
  const [state, setState] = useState<CommunityPageState>({ kind: "loading" });
  const [outOfDate, setOutOfDate] = useState(false);
  const [reloads, setReloads] = useState(0);
  // Only the newest read may change the screen.
  const latest = useRef(0);

  const load = useCallback(async () => {
    const call = ++latest.current;
    const result = await loadCommunityDetail(communityId, userId);
    const closed = result.status === "not_found" ? await fetchPrivateCommunity(communityId) : null;
    if (call !== latest.current) return;
    setOutOfDate(result.status === "error");
    setState((before) => {
      if (result.status === "ok") return { kind: "ready", detail: result.detail };
      if (result.status === "not_found") return { kind: "notFound", closed };
      return before.kind === "ready" ? before : { kind: "error" };
    });
  }, [communityId, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = useCallback(() => {
    setReloads((count) => count + 1);
    return load();
  }, [load]);
  useRefreshOnReturn(refresh);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    void refresh();
  }, [refresh]);

  return { state, outOfDate, reloads, refresh, retry };
}
