import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
// until the new one arrives, unless this list was already read: then its rows are there at once and are
// read again quietly. Coming back to the screen reads the list again quietly.

const TYPING_DELAY_MS = 350;

type Rows = { items: ListedCubemeet[]; hasMore: boolean };
type Loaded = Rows & { key: string };

// `enabled` off: nothing is read yet (a search without a word). `tab`: this is one of the four tabs.
export function useCubemeetsList(
  { status, mine, communityId, search, visitor = false }: ListQuery,
  enabled = true,
  tab = false,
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

  // The rows of every list read so far, except of a search. They go with the screen, so nothing of one
  // account is left for the next.
  const [kept, setKept] = useState<Record<string, Rows>>({});
  const list = JSON.stringify(query);
  if (data !== null && data.key === key && query.search === "" && kept[list] !== data) {
    setKept({ ...kept, [list]: data });
  }
  if (data !== null && data.key !== key && kept[list] !== undefined && failedKey !== key) {
    setData({ ...kept[list], key });
    setMoreState("idle");
  }
  const shownCount = data !== null && data.key === key ? data.items.length : 0;
  const shown = useRef(0);
  useEffect(() => {
    shown.current = shownCount;
  }, [shownCount]);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    const timer = setTimeout(
      () => {
        // As many as are there already.
        const count = Math.max(shown.current, LIST_PAGE_SIZE);
        void fetchCubemeetsPage(query, 0, count).then((result) => {
          if (!active) return;
          if (result.ok) {
            setData((current) =>
              // More were loaded meanwhile.
              current?.key === key && current.items.length > count
                ? current
                : { key, items: result.items, hasMore: result.hasMore },
            );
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
  const failed = failedKey === key || outOfDateKey === key;
  useRefreshOnReturn(refresh, tab ? { failed } : undefined);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedKey === key && data?.key !== key ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    stale: data !== null && data.key !== key,
    outOfDate: view === "ready" && failed,
    moreState,
    loadMore,
    refresh,
    retry,
  };
}
