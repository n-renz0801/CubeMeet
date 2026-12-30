import {
  parseHm,
  parseYmd,
  toStatus,
  type CubemeetRecord,
} from "@/features/cubemeets/cubemeets-api";
import { toKind } from "@/features/cubemeets/kind";
import { DEFAULT_LOCATION } from "@/features/cubemeets/location-sheet";
import { supabase } from "@/lib/supabase";

// What someone without the link may know about something private. Of a Cubemeet never the place.
export type PrivatePageInfo = {
  name: string;
  // Null for a community.
  cubemeet: Pick<CubemeetRecord, "kind" | "dates" | "location" | "status"> | null;
  // Who can give them the link: the organizer or the owner.
  person: { id: string; name: string; username: string | null; avatarPath: string | null };
};

// Null when there is no such Cubemeet, or it is not private. A failed read counts as null too: the page
// then says that it is not available.
export async function fetchPrivateCubemeet(id: string): Promise<PrivatePageInfo | null> {
  try {
    const { data, error } = await supabase.rpc("get_private_cubemeet", { p_cubemeet_id: id });
    const row = error ? undefined : data[0];
    if (!row) return null;
    return {
      name: row.name.trim() || "Untitled Cubemeet",
      cubemeet: {
        kind: toKind(row.kind),
        status: toStatus(row.status),
        location: DEFAULT_LOCATION,
        dates: {
          startDate: parseYmd(row.start_date),
          startTime: parseHm(row.start_time),
          endDate: parseYmd(row.end_date),
          endTime: parseHm(row.end_time),
          endEdited: true,
          tzId: row.time_zone,
        },
      },
      person: {
        id: row.organizer_id,
        name: row.organizer_name,
        username: row.organizer_username,
        avatarPath: row.organizer_avatar,
      },
    };
  } catch {
    return null;
  }
}

export async function fetchPrivateCommunity(id: string): Promise<PrivatePageInfo | null> {
  try {
    const { data, error } = await supabase.rpc("get_private_community", { p_community_id: id });
    const row = error ? undefined : data[0];
    if (!row) return null;
    return {
      name: row.name,
      cubemeet: null,
      person: {
        id: row.owner_id,
        name: row.owner_name,
        username: row.owner_username,
        avatarPath: row.owner_avatar,
      },
    };
  } catch {
    return null;
  }
}
