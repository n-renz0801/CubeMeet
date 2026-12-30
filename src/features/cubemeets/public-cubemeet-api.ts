import { supabase } from "@/lib/supabase";

import type { DatesValue } from "./dates-model";
import { toKind, type CubemeetKind } from "./kind";
import { datesOf, locationOf, toListedStatus, type ListedStatus } from "./list-cubemeets-api";
import type { LocationValue } from "./location-sheet";

// One Cubemeet for someone without an account. The database function returns nothing about people:
// no numbers, organizers, times, meeting link or how to find the place.
export type PublicCubemeet = {
  id: string;
  name: string;
  status: ListedStatus;
  kind: CubemeetKind;
  description: string;
  dates: DatesValue;
  location: LocationValue;
  events: { code: string; name: string }[];
  // "Round 2" or "Final" of each event that has a round going on.
  live: { code: string; name: string; round: string; first: boolean }[];
  canJoin: boolean;
};

export type PublicCubemeetState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "notFound" }
  | { kind: "ready"; cubemeet: PublicCubemeet };

type LiveRound = { event: string; round: number; rounds: number };

export async function fetchPublicCubemeet(id: string): Promise<PublicCubemeetState> {
  if (id === "") return { kind: "notFound" };
  try {
    const { data, error } = await supabase.rpc("get_public_cubemeet", { p_cubemeet_id: id });
    if (error || !data) return { kind: "error" };
    const row = data[0];
    const status = row ? toListedStatus(row.status) : null;
    if (!row || status === null) return { kind: "notFound" };
    const events = row.event_codes.map((code, index) => ({ code, name: row.event_names[index] }));
    return {
      kind: "ready",
      cubemeet: {
        id: row.id,
        name: row.name,
        status,
        kind: toKind(row.kind),
        description: row.description ?? "",
        dates: datesOf(row),
        location: locationOf(row),
        events,
        live: (row.live_rounds as LiveRound[]).map(({ event, round, rounds }) => ({
          code: event,
          name: events.find((item) => item.code === event)?.name ?? event,
          round: round === rounds ? "Final" : "Round " + round,
          first: round === 1,
        })),
        canJoin: row.joining_open === true,
      },
    };
  } catch {
    return { kind: "error" };
  }
}
