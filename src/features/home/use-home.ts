import { useCallback, useEffect, useRef, useState } from "react";

import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";

import { fetchHome, type HomeData } from "./home-api";

// The data of Home. What stands on the stage changes only when Home opens again or is pulled down;
// after you joined something the page is read again with the same Cubemeet on top.
export function useHome(userId: string | null, enabled: boolean) {
  const [data, setData] = useState<HomeData | null>(null);
  const [failed, setFailed] = useState(false);
  // The Cubemeet on the stage you joined a moment ago.
  const [joinedId, setJoinedId] = useState<string | null>(null);
  // Only the newest read counts.
  const latest = useRef(0);

  const read = useCallback(
    async (keepStage: boolean) => {
      if (!enabled) return;
      const call = ++latest.current;
      const next = await fetchHome(userId);
      if (call !== latest.current) return;
      setFailed(next === null);
      if (next === null) return;
      if (!keepStage) setJoinedId(null);
      setData((old) => {
        const before = old?.stage;
        if (!keepStage || !before) return next;
        if (next.stage?.id === before.id) return next;
        // Another one would take over now. It waits below until Home opens again.
        const same = next.live.find((meet) => meet.id === before.id) ?? before;
        const others = next.stage?.status === "ongoing" ? [next.stage, ...next.live] : next.live;
        return {
          ...next,
          stage: same,
          live: others.filter((meet) => meet.id !== before.id),
          coming: next.coming.filter((item) => item.id !== before.id),
        };
      });
    },
    [enabled, userId],
  );

  useEffect(() => {
    // The state is set when the answer arrives.
    void Promise.resolve().then(() => read(false));
  }, [read]);

  const refresh = useCallback(() => read(false), [read]);
  useRefreshOnReturn(refresh);

  const onStage = data?.stage;
  const afterJoin = useCallback(async () => {
    // Shown only once the new read says you are in it.
    if (onStage && !onStage.isIn) setJoinedId(onStage.id);
    await read(true);
  }, [onStage, read]);

  return { data, failed, joinedId, refresh, afterJoin };
}
