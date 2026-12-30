import { useCallback, useEffect, useState } from "react";

import { DEFAULT_COMMUNITY, type CommunitiesState, type CommunityChoice } from "./community-sheet";
import { fetchOwnedCommunities, type CubemeetRecord, type OwnedCommunity } from "./cubemeets-api";
import { DEFAULT_DATES, type DatesValue, type Hm, type Ymd } from "./dates-model";
import type { EventPlan } from "./event-plan";
import type { CubemeetKind } from "./kind";
import { DEFAULT_LOCATION, type LocationValue } from "./location-sheet";

// The fields of a Cubemeet, shared by creating and editing.
export type CubemeetValues = {
  name: string;
  kind: CubemeetKind;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  community: CommunityChoice;
  // Its own switch, also kept while a private community decides.
  ownPrivate: boolean;
  events: EventPlan[];
};

// Whether these values make a private Cubemeet: by its own switch, or because its community is private.
export function isPrivateWith(values: Pick<CubemeetValues, "ownPrivate" | "community">): boolean {
  return values.ownPrivate || values.community?.isPrivate === true;
}

function ymdPart(date: Ymd | null): string {
  return date ? date.y + "-" + date.m + "-" + date.d : "";
}

function hmPart(time: Hm | null): string {
  return time ? time.h + ":" + time.min : "";
}

// Everything the person can change, as one text, written the way it is saved (trimmed). Comparing
// two of these tells whether the form changed since the last save.
function snapshotOf(values: CubemeetValues): string {
  const { location, dates } = values;
  return JSON.stringify([
    values.name.trim(),
    values.kind,
    values.description.trim(),
    location.type,
    location.venue.trim(),
    location.address.trim(),
    location.instructions.trim(),
    location.platform.trim(),
    location.link.trim(),
    ymdPart(dates.startDate),
    hmPart(dates.startTime),
    ymdPart(dates.endDate),
    hmPart(dates.endTime),
    dates.tzId,
    values.community?.id ?? null,
    values.ownPrivate,
    values.events.map((event) => [event.code, event.rounds]),
  ]);
}

// The state of the form: the values, whether they differ from the saved copy (or from the
// defaults of a new Cubemeet), and the name check.
export function useCubemeetForm(initial: CubemeetRecord | null, initialEvents: EventPlan[]) {
  const [start] = useState<CubemeetValues>(() => ({
    name: initial?.name ?? "",
    kind: initial?.kind ?? "competitive",
    description: initial?.description ?? "",
    location: initial?.location ?? DEFAULT_LOCATION,
    dates: initial?.dates ?? DEFAULT_DATES,
    community: initial?.community ?? DEFAULT_COMMUNITY,
    ownPrivate: initial?.ownPrivate ?? false,
    events: initialEvents,
  }));
  const [values, setValues] = useState(start);
  const [nameError, setNameError] = useState<string | null>(null);

  function set(patch: Partial<CubemeetValues>) {
    setValues((current) => ({ ...current, ...patch }));
    if (patch.name !== undefined) setNameError(null);
  }

  // The name is the only required field. False when it is missing (the field then says so).
  function checkName(): boolean {
    if (values.name.trim() !== "") return true;
    setNameError("Give it a name first.");
    return false;
  }

  return {
    values,
    set,
    nameError,
    checkName,
    hasUnsaved: snapshotOf(values) !== snapshotOf(start),
  };
}

export type CubemeetForm = ReturnType<typeof useCubemeetForm>;

// The communities the person owns, for the Community sheet.
export function useOwnedCommunities() {
  const [items, setItems] = useState<OwnedCommunity[]>([]);
  const [state, setState] = useState<CommunitiesState>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void fetchOwnedCommunities().then((result) => {
      if (!active) return;
      if (result.ok) setItems(result.items);
      setState(result.ok ? "ready" : "error");
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState("loading");
    setAttempt((value) => value + 1);
  }, []);

  return { items, state, retry };
}
