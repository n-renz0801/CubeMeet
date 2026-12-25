import { useCallback, useEffect, useState } from "react";

import type { CubemeetRole } from "./cubemeet-access";
import { currentUserId, fetchCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchMyEventCodes } from "./my-events-api";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";
import { fetchRegistration, type Registration } from "./registration-api";
import { fetchRounds, type Round } from "./rounds-api";

// Everything the Cubemeet page shows. A part that could not be read is null; the page still opens
// and that part offers to try again.
export type CubemeetPage = {
  cubemeet: CubemeetRecord;
  role: CubemeetRole;
  organizers: OrganizerPerson[] | null;
  registration: Registration | null;
  events: CubemeetEvent[] | null;
  rounds: Round[];
  // The events the signed-in person joined.
  myEventCodes: string[];
};

export type CubemeetPageState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "notFound" }
  | ({ kind: "ready" } & CubemeetPage);

async function loadPage(id: string): Promise<CubemeetPageState> {
  if (id === "") return { kind: "notFound" };
  const [record, viewerId, people, registration, events, rounds, mine] = await Promise.all([
    fetchCubemeet(id),
    currentUserId().catch(() => null),
    fetchOrganizers(id),
    fetchRegistration(id),
    fetchEvents(id),
    fetchRounds(id),
    fetchMyEventCodes(id),
  ]);
  if (!record.ok) return { kind: record.notFound ? "notFound" : "error" };
  // A draft has no page: it opens in the create flow.
  if (record.cubemeet.status === "draft") return { kind: "notFound" };

  let role: CubemeetRole = "visitor";
  if (viewerId !== null && viewerId === record.cubemeet.creatorId) role = "creator";
  else if (people.ok && people.items.some((person) => person.id === viewerId)) role = "organizer";

  return {
    kind: "ready",
    cubemeet: record.cubemeet,
    role,
    organizers: people.ok ? people.items : null,
    registration: registration.ok ? registration.registration : null,
    events: events.ok ? events.items : null,
    rounds: rounds.ok ? rounds.items : [],
    myEventCodes: mine.ok ? mine.codes : [],
  };
}

// One load for the whole Cubemeet page. What is shown stays on screen until a newer copy arrives,
// and a failed re-read keeps the old copy (`outOfDate`).
export function useCubemeetPage(id: string) {
  // Always starts as loading: on the web the page is built without its id, and the first draw must
  // match that copy.
  const [state, setState] = useState<CubemeetPageState>({ kind: "loading" });

  const [outOfDate, setOutOfDate] = useState(false);

  const refresh = useCallback(async () => {
    const next = await loadPage(id).catch((): CubemeetPageState => ({ kind: "error" }));
    setOutOfDate(next.kind === "error");
    setState((previous) => (next.kind === "error" && previous.kind === "ready" ? previous : next));
  }, [id]);

  useEffect(() => {
    let active = true;
    void loadPage(id)
      .catch((): CubemeetPageState => ({ kind: "error" }))
      .then((next) => {
        if (active) setState(next);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    void refresh();
  }, [refresh]);

  return { state, outOfDate, refresh, retry };
}
