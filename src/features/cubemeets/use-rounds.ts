import { useCallback, useEffect, useState } from "react";

import { fetchCubemeet } from "./cubemeets-api";
import { fetchEvents } from "./events-api";
import { fetchRounds, type Round } from "./rounds-api";

// Loads the rounds of ONE event of a Cubemeet (Phase 7 slice 7b) together with the event's name
// and whether the Cubemeet is Concluded (the screen shows a quiet note and no buttons then).
// `missing` is true when the event is no longer on the Cubemeet. A retry keeps the list on screen
// until the new copy arrives; the failed frame shows only when the latest request failed. State is
// set inside the promise callback, as the lint rules ask.

type Loaded = {
  rounds: Round[];
  eventName: string;
  missing: boolean;
  concluded: boolean;
  ended: boolean;
};

export function useRounds(cubemeetId: string, eventCode: string) {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Loaded | null>(null);
  const [failedAttempt, setFailedAttempt] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchRounds(cubemeetId),
      fetchEvents(cubemeetId),
      fetchCubemeet(cubemeetId),
    ]).then(([rounds, events, cubemeet]) => {
      if (!active) return;
      if (rounds.ok && events.ok) {
        const event = events.items.find((item) => item.code === eventCode);
        setData({
          rounds: rounds.items.filter((item) => item.eventCode === eventCode),
          eventName: event?.name ?? eventCode,
          missing: event === undefined,
          ended: event?.isEnded ?? false,
          concluded: cubemeet.ok && cubemeet.cubemeet.status === "concluded",
        });
        setFailedAttempt(null);
      } else {
        setFailedAttempt(attempt);
      }
    });
    return () => {
      active = false;
    };
  }, [cubemeetId, eventCode, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: "loading" | "error" | "ready" =
    failedAttempt === attempt ? "error" : data === null ? "loading" : "ready";

  return {
    view,
    rounds: data?.rounds ?? [],
    eventName: data?.eventName ?? "",
    missing: data?.missing ?? false,
    concluded: data?.concluded ?? false,
    ended: data?.ended ?? false,
    retry,
  };
}
