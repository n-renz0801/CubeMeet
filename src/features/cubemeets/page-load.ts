import { useCallback, useEffect, useRef, useState } from "react";

import type { CubemeetRole } from "./cubemeet-access";
import { currentUserId, fetchCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { fetchOrganizers, type OrganizerPerson } from "./organizers-api";

export type PageLoad<T> =
  { kind: "loading" } | { kind: "error" } | { kind: "notFound" } | ({ kind: "ready" } & T);

// One load for a page. What is shown stays on screen until a newer copy arrives, and a failed re-read
// keeps the old copy (`outOfDate`). Pass a stable function (useCallback).
export function usePageLoad<T>(load: () => Promise<PageLoad<T>>) {
  const [state, setState] = useState<PageLoad<T>>({ kind: "loading" });
  const [outOfDate, setOutOfDate] = useState(false);

  // Only the newest read may change the page.
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const call = ++latest.current;
    const next = await load().catch((): PageLoad<T> => ({ kind: "error" }));
    if (call !== latest.current) return;
    setOutOfDate(next.kind === "error");
    setState((previous) => (next.kind === "error" && previous.kind === "ready" ? previous : next));
  }, [load]);

  useEffect(() => {
    let active = true;
    const call = ++latest.current;
    void load()
      .catch((): PageLoad<T> => ({ kind: "error" }))
      .then((next) => {
        if (active && call === latest.current) setState(next);
      });
    return () => {
      active = false;
    };
  }, [load]);

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    void refresh();
  }, [refresh]);

  return { state, outOfDate, refresh, retry };
}

export type Crew = {
  cubemeet: CubemeetRecord;
  role: CubemeetRole;
  // The signed-in person, or null when the session cannot be read.
  myId: string | null;
  // The creator first.
  creator: OrganizerPerson;
  organizers: OrganizerPerson[];
};

// The Cubemeet, the people who run it, and how the signed-in person stands. A draft has none of the
// pages that need this.
export async function fetchCrew(cubemeetId: string): Promise<PageLoad<Crew>> {
  if (cubemeetId === "") return { kind: "notFound" };
  const [record, people, myId] = await Promise.all([
    fetchCubemeet(cubemeetId),
    fetchOrganizers(cubemeetId),
    currentUserId(),
  ]);
  // Nobody signed in: the database gives nothing away, and trying again would not help.
  if (!record.ok) return { kind: record.notFound || myId === null ? "notFound" : "error" };
  const { cubemeet } = record;
  if (cubemeet.status === "draft") return { kind: "notFound" };
  if (!people.ok) return { kind: "error" };

  const creator: OrganizerPerson = people.items.find((item) => item.id === cubemeet.creatorId) ?? {
    id: cubemeet.creatorId,
    name: cubemeet.creator?.name ?? "Deleted User",
    username: "",
    avatarPath: cubemeet.creator?.avatarPath ?? null,
  };
  const organizers = people.items.filter((item) => item.id !== cubemeet.creatorId);
  const role =
    myId === null
      ? "visitor"
      : myId === creator.id
        ? "creator"
        : organizers.some((item) => item.id === myId)
          ? "organizer"
          : "visitor";
  return { kind: "ready", cubemeet, role, myId, creator, organizers };
}
