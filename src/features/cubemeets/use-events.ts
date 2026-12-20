import { useCallback, useEffect, useState } from "react";

import { fetchCubemeet } from "./cubemeets-api";
import { fetchEvents, type CubemeetEvent } from "./events-api";

// Loads the events of one Cubemeet (Phase 7 slice 7a) together with whether the Cubemeet is
// Concluded (the screen shows a quiet note and no buttons then). A retry keeps the list on screen
// until the new copy arrives; the failed frame shows only when the latest request failed. State is
// set inside the promise callback, as the lint rules ask.

type Loaded = { items: CubemeetEvent[]; concluded: boolean };

export function useEvents(cubemeetId: string) {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Loaded | null>(null);
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchEvents(cubemeetId), fetchCubemeet(cubemeetId)]).then(
      ([events, cubemeet]) => {
        if (!active) return;
        if (events.ok) {
          setData({
            items: events.items,
            concluded: cubemeet.ok && cubemeet.cubemeet.status === "concluded",
          });
          setFailedAttempt(null);
        } else {
          setFailedAttempt(attempt);
        }
      },
    );
    return () => {
      active = false;
    };
  }, [cubemeetId, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedAttempt === attempt ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    items: data?.items ?? [],
    concluded: data?.concluded ?? false,
    retry,
  };
}
