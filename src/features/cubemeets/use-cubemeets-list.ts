import { useCallback, useEffect, useState } from "react";

import { fetchCubemeetsPage, type ListedCubemeet, type ListedStatus } from "./list-cubemeets-api";

// Loads the Cubemeets list for a status filter (null for all) and a (trimmed) search text. Typing
// waits a moment before it asks the database, so each letter is not a request. A new filter or
// search keeps the old list on screen (dimmed, `stale`) until the new first page arrives. State is
// set inside promise and timer callbacks, as the lint rules ask.

const TYPING_DELAY_MS = 350;

type Loaded = { key: string; items: ListedCubemeet[]; hasMore: boolean };

export type MoreState = "idle" | "loading" | "error";

// Identifies one first-page request: the filter, the search text and the retry count.
function requestKey(status: ListedStatus | null, search: string, attempt: number): string {
  return attempt + ":" + (status ?? "all") + ":" + search;
}

export function useCubemeetsList(status: ListedStatus | null, search: string) {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Loaded | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [moreState, setMoreState] = useState<MoreState>("idle");
  const key = requestKey(status, search, attempt);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () => {
        void fetchCubemeetsPage(status, search, 0).then((result) => {
          if (!active) return;
          const finishedKey = requestKey(status, search, attempt);
          if (result.ok) {
            setData({ key: finishedKey, items: result.items, hasMore: result.hasMore });
            setFailedKey(null);
            setMoreState("idle");
          } else {
            setFailedKey(finishedKey);
          }
        });
      },
      search === "" ? 0 : TYPING_DELAY_MS,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [status, search, attempt]);

  const loadMore = useCallback(() => {
    if (data === null || data.key !== key || !data.hasMore || moreState === "loading") return;
    const offset = data.items.length;
    setMoreState("loading");
    void fetchCubemeetsPage(status, search, offset).then((result) => {
      if (!result.ok) {
        setMoreState("error");
        return;
      }
      setData((current) => {
        if (current === null || current.key !== key) return current;
        const seen = new Set(current.items.map((item) => item.id));
        const added = result.items.filter((item) => !seen.has(item.id));
        return { key: current.key, items: [...current.items, ...added], hasMore: result.hasMore };
      });
      setMoreState("idle");
    });
  }, [data, key, moreState, search, status]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedKey === key ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    stale: data !== null && data.key !== key,
    moreState,
    loadMore,
    retry,
  };
}
