import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";

import { changeCount } from "@/lib/changes";

// A tab does not read again for this long, unless something changed.
const GOOD_FOR_MS = 30_000;

const now = () => ({ at: Date.now(), changes: changeCount() });

// Reads again when the person comes back to a screen, because something may have changed on the one they
// came from. The first focus is the normal first load, so it is skipped.
// `tab` is for the four tabs, which people go back and forth between: what was read a moment ago is still
// good there, unless this app changed something since, or that read failed. They may also have loaded
// long before they are first opened, so their first focus is like any other.
export function useRefreshOnReturn(refresh: () => unknown, tab?: { failed: boolean }) {
  const isTab = tab !== undefined;
  const failed = tab?.failed ?? false;
  const latest = useRef({ refresh, failed });
  useEffect(() => {
    latest.current = { refresh, failed };
  }, [refresh, failed]);

  // When the last read began. The first one begins with the screen.
  const last = useRef<ReturnType<typeof now> | null>(null);
  useEffect(() => {
    last.current = now();
  }, []);

  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      const opening = first.current;
      first.current = false;
      if (isTab) {
        const read = last.current;
        const good =
          read !== null &&
          read.changes === changeCount() &&
          Date.now() - read.at < GOOD_FOR_MS &&
          !latest.current.failed;
        if (good) return;
      } else if (opening) return;
      last.current = now();
      void latest.current.refresh();
    }, [isTab]),
  );
}
