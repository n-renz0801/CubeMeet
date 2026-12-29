import { useCallback, useEffect, useMemo, useState } from "react";

import type { MoreState } from "@/components/ui/load-more";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";

import {
  fetchCubemeetsPage,
  LIST_PAGE_SIZE,
  type ListedCubemeet,
  type ListQuery,
} from "./list-cubemeets-api";

// Loads a list of Cubemeets for a filter and a (trimmed) search text. Typing waits a moment before
// it asks the database. A new filter or search keeps the old list on screen (dimmed, `stale`)
// until the new one arrives. Coming back to the screen reads the list again quietly.

const TYPING_DELAY_MS = 350;

type Loaded = { key: string; items: ListedCubemeet[]; hasMore: boolean };

// `enabled` off: nothing is read yet (a search without a word).
export function useCubemeetsList(
  { status, mine, communityId, search, visitor = false }: ListQuery,
  enabled = true,
) {
  const query = useMemo(
    () => ({ status, mine, communityId, search, visitor }),
    [status, mine, communityId, search, visitor],
  );
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Loaded | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  // The request whose last quiet re-read failed: its list is still shown, but may be old.
  const [outOfDateKey, setOutOfDateKey] = useState<string | null>(null);
  const [moreState, setMoreState] = useState<MoreState>("idle");
  // Identifies one first-page request.
  const key = JSON.stringify([attempt, query]);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    const timer = setTimeout(
      () => {
        void fetchCubemeetsPage(query, 0).then((result) => {
          if (!active) return;
          if (result.ok) {
            setData({ key, items: result.items, hasMore: result.hasMore });
            setFailedKey(null);
            setOutOfDateKey(null);
            setMoreState("idle");
          } else {
            setFailedKey(key);
          }
        });
      },
      query.search === "" ? 0 : TYPING_DELAY_MS,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, key, enabled]);

  const loadMore = useCallback(() => {
    if (data === null || data.key !== key || !data.hasMore || moreState === "loading") return;
    setMoreState("loading");
    void fetchCubemeetsPage(query, data.items.length).then((result) => {
      if (!result.ok) {
        setMoreState("error");
        return;
      }
      setData((current) => {
        if (current === null || current.key !== key) return current;
        const seen = new Set(current.items.map((item) => item.id));
        const added = result.items.filter((item) => !seen.has(item.id));
        return { key, items: [...current.items, ...added], hasMore: result.hasMore };
      });
      setMoreState("idle");
    });
  }, [data, key, moreState, query]);

  // Reads as many rows as are on screen. A failure keeps the old list and marks it out of date.
  const shownCount = data?.items.length ?? 0;
  const refresh = useCallback(async () => {
    if (!enabled) return;
    const result = await fetchCubemeetsPage(query, 0, Math.max(shownCount, LIST_PAGE_SIZE));
    if (!result.ok) {
      setOutOfDateKey(key);
      return;
    }
    setOutOfDateKey(null);
    setData((current) =>
      current === null || current.key === key
        ? { key, items: result.items, hasMore: result.hasMore }
        : current,
    );
    setFailedKey((current) => (current === key ? null : current));
  }, [enabled, key, query, shownCount]);
  useRefreshOnReturn(refresh);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedKey === key ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    stale: data !== null && data.key !== key,
    outOfDate: view === "ready" && outOfDateKey === key,
    moreState,
    loadMore,
    refresh,
    retry,
  };
}
