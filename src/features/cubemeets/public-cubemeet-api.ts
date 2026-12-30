import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

import type { DatesValue } from "./dates-model";
import { toKind, type CubemeetKind } from "./kind";
import { datesOf, locationOf, toListedStatus, type ListedStatus } from "./list-cubemeets-api";
import type { LocationValue } from "./location-sheet";
import type { PageLoad } from "./page-load";

// One Cubemeet for someone without an account. The database function returns nothing about people:
// no numbers, organizers, times, meeting link or how to find the place.
export type PublicCubemeet = {
  id: string;
  name: string;
  status: ListedStatus;
  kind: CubemeetKind;
  // Only seen through its link.
  isPrivate: boolean;
  description: string;
  dates: DatesValue;
  location: LocationValue;
  events: { code: string; name: string }[];
  // "Round 2" or "Final" of each event that has a round going on.
  live: { code: string; name: string; round: string; first: boolean }[];
  canJoin: boolean;
};

type PublicRow = Omit<
  Database["public"]["Functions"]["get_public_cubemeet"]["Returns"][number],
  "is_private"
> & { is_private?: boolean };

type LiveRound = { event: string; round: number; rounds: number };

// Null for a draft, or a state this version doesn't know.
export function toPublicCubemeet(row: PublicRow): PublicCubemeet | null {
  const status = toListedStatus(row.status);
  if (status === null) return null;
  const events = row.event_codes.map((code, index) => ({ code, name: row.event_names[index] }));
  return {
    id: row.id,
    name: row.name,
    status,
    kind: toKind(row.kind),
    isPrivate: row.is_private === true,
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
  };
}

export async function fetchPublicCubemeet(
  id: string,
): Promise<PageLoad<{ cubemeet: PublicCubemeet }>> {
  if (id === "") return { kind: "notFound" };
  try {
    const { data, error } = await supabase.rpc("get_public_cubemeet", { p_cubemeet_id: id });
    if (error || !data) return { kind: "error" };
    const cubemeet = data[0] ? toPublicCubemeet(data[0]) : null;
    return cubemeet === null ? { kind: "notFound" } : { kind: "ready", cubemeet };
  } catch {
    return { kind: "error" };
  }
}
