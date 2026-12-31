import { useCallback, useEffect, useState } from "react";

import { fetchPrivateCubemeet, type PrivatePageInfo } from "@/features/sharing/private-api";

import type { CubemeetRole } from "./cubemeet-access";
import { fetchMyInvitation, type MyInvitation } from "./cubemeet-invitations-api";
import {
  currentUserId,
  fetchCubemeet,
  fetchMemberCount,
  type CubemeetRecord,
} from "./cubemeets-api";
import { fetchEvents, type CubemeetEvent } from "./events-api";
import { fetchMyEventCodes } from "./my-events-api";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";
import { fetchOutcomes, type Outcomes } from "./outcomes";
import { fetchParticipantsPage, type Participant } from "./participants-api";
import { fetchRegistration, type Registration } from "./registration-api";
import { fetchRounds, type Round } from "./rounds-api";
import { countScrambles, type ScrambleCount } from "./scrambles-api";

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
  // What I am invited to and have not answered.
  invitation: MyInvitation | null;
  // The first few people who joined.
  faces: Participant[];
  // Members of its community.
  memberCount: number | null;
  // Organizers, until it is finished: how many scrambles each round has.
  scrambles: Map<string, ScrambleCount> | null;
  // Once it is finished: the winners, and my own results.
  outcomes: Outcomes | null;
};

export type CubemeetPageState =
  | { kind: "loading" }
  | { kind: "error" }
  // `closed`: it is there, but private, and this person has no link to it.
  | { kind: "notFound"; closed: PrivatePageInfo | null }
  | ({ kind: "ready" } & CubemeetPage);

async function loadPage(id: string, manages: boolean): Promise<CubemeetPageState> {
  if (id === "") return { kind: "notFound", closed: null };
  const viewer = currentUserId().catch(() => null);
  const [record, viewerId, people, registration, events, rounds, mine, faces, invitation] =
    await Promise.all([
      fetchCubemeet(id),
      viewer,
      fetchOrganizers(id),
      fetchRegistration(id),
      fetchEvents(id),
      fetchRounds(id),
      fetchMyEventCodes(id),
      fetchParticipantsPage(id, "", 0, 5),
      viewer.then((me) => (me === null ? null : fetchMyInvitation(id, me))),
    ]);
  if (!record.ok) {
    if (!record.notFound) return { kind: "error" };
    return { kind: "notFound", closed: await fetchPrivateCubemeet(id) };
  }
  // A draft has no page: it opens in the create flow.
  if (record.cubemeet.status === "draft") return { kind: "notFound", closed: null };

  let role: CubemeetRole = "visitor";
  if (viewerId !== null && viewerId === record.cubemeet.creatorId) role = "creator";
  else if (people.ok && people.items.some((person) => person.id === viewerId)) role = "organizer";

  const { status, community } = record.cubemeet;
  const roundItems = rounds.ok ? rounds.items : [];
  const myEventCodes = mine.ok ? mine.codes : [];
  // The page of a live one shows none of these.
  const [memberCount, scrambles, outcomes] = await Promise.all([
    community && status !== "ongoing" ? fetchMemberCount(community.id) : null,
    role !== "visitor" && (status === "upcoming" || (status === "ongoing" && manages))
      ? countScrambles(roundItems.map((round) => round.id))
      : null,
    status === "concluded" && !manages && events.ok && rounds.ok
      ? fetchOutcomes(events.items, roundItems, myEventCodes, viewerId)
      : null,
  ]);

  return {
    kind: "ready",
    cubemeet: record.cubemeet,
    role,
    organizers: people.ok ? people.items : null,
    registration: registration.ok ? registration.registration : null,
    events: events.ok ? events.items : null,
    rounds: roundItems,
    myEventCodes,
    invitation,
    faces: faces.ok ? faces.items : [],
    memberCount,
    scrambles,
    outcomes,
  };
}

// One load for the whole Cubemeet page, and for Manage (`manages`). What is shown stays on screen until a newer copy arrives,
// and a failed re-read keeps the old copy (`outOfDate`).
export function useCubemeetPage(id: string, manages = false) {
  // Always starts as loading: on the web the page is built without its id, and the first draw must
  // match that copy.
  const [state, setState] = useState<CubemeetPageState>({ kind: "loading" });

  const [outOfDate, setOutOfDate] = useState(false);

  const refresh = useCallback(async () => {
    const next = await loadPage(id, manages).catch((): CubemeetPageState => ({ kind: "error" }));
    setOutOfDate(next.kind === "error");
    setState((previous) => (next.kind === "error" && previous.kind === "ready" ? previous : next));
  }, [id, manages]);

  useEffect(() => {
    let active = true;
    void loadPage(id, manages)
      .catch((): CubemeetPageState => ({ kind: "error" }))
      .then((next) => {
        if (active) setState(next);
      });
    return () => {
      active = false;
    };
  }, [id, manages]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    void refresh();
  }, [refresh]);

  return { state, outOfDate, refresh, retry };
}

export function cubemeetName(cubemeet: CubemeetRecord): string {
  return cubemeet.name.trim() || "Untitled Cubemeet";
}
