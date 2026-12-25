import { useCallback, useEffect, useRef, useState } from "react";

import { fetchCubemeet } from "./cubemeets-api";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchRounds, type Round } from "./rounds-api";

// Loads the events of one Cubemeet together with whether it is Concluded (the screen shows no
// buttons then) and every round of it. A failed re-read keeps what is on screen (`outOfDate`); the
// failed frame shows only when there is nothing to show.

type Loaded = { items: CubemeetEvent[]; concluded: boolean; rounds: Round[] };

export function useEvents(cubemeetId: string) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  // Only the newest read may change the screen.
  const latest = useRef(0);

  const refresh = useCallback(() => {
    const call = ++latest.current;
    return Promise.all([
      fetchEvents(cubemeetId),
      fetchCubemeet(cubemeetId),
      fetchRounds(cubemeetId),
    ]).then(([events, cubemeet, rounds]) => {
      if (call !== latest.current) return;
      if (events.ok && rounds.ok) {
        setData((current) => ({
          items: events.items,
          concluded: cubemeet.ok
            ? cubemeet.cubemeet.status === "concluded"
            : (current?.concluded ?? false),
          rounds: rounds.items,
        }));
        setFailed(false);
      } else {
        setFailed(true);
      }
    });
  }, [cubemeetId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const retry = useCallback(() => {
    setFailed(false);
    void refresh();
  }, [refresh]);

  const view: "loading" | "error" | "ready" =
    data !== null ? "ready" : failed ? "error" : "loading";

  return {
    view,
    items: data?.items ?? [],
    concluded: data?.concluded ?? false,
    rounds: data?.rounds ?? [],
    outOfDate: failed && data !== null,
    refresh,
    retry,
  };
}
