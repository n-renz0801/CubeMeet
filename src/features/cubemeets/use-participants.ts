import { useCallback, useEffect, useState } from "react";

import { fetchParticipantsPage, type Participant } from "./participants-api";
import type { MoreState } from "@/components/ui/load-more";

// Loads the participants of one Cubemeet for a (trimmed) search text, same pattern as
// `use-cubemeets-list.ts`: typing waits a moment before it asks the database, a new search keeps
// the old list on screen (dimmed, `stale`) until the new first page arrives, and Load more adds
// the next page. `total` keeps the last known count of everyone listed, so the title does not lose
// its number while a search finds nobody. State is set inside promise and timer callbacks, as the
// lint rules ask.

const TYPING_DELAY_MS = 350;

type Loaded = { key: string; items: Participant[]; hasMore: boolean };

// Identifies one first-page request: the Cubemeet, the search text and the retry count.
function requestKey(cubemeetId: string, search: string, attempt: number): string {
  return attempt + ":" + cubemeetId + ":" + search;
}

export function useParticipants(cubemeetId: string, search: string) {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Loaded | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [moreState, setMoreState] = useState<MoreState>("idle");
  const key = requestKey(cubemeetId, search, attempt);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () => {
        void fetchParticipantsPage(cubemeetId, search, 0).then((result) => {
          if (!active) return;
          const finishedKey = requestKey(cubemeetId, search, attempt);
          if (result.ok) {
            setData({ key: finishedKey, items: result.items, hasMore: result.hasMore });
            if (result.total !== null) setTotal(result.total);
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
  }, [cubemeetId, search, attempt]);

  const loadMore = useCallback(() => {
    if (data === null || data.key !== key || !data.hasMore || moreState === "loading") return;
    const offset = data.items.length;
    setMoreState("loading");
    void fetchParticipantsPage(cubemeetId, search, offset).then((result) => {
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
  }, [cubemeetId, data, key, moreState, search]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedKey === key ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    stale: data !== null && data.key !== key,
    moreState,
    total,
    loadMore,
    retry,
  };
}
