import { supabase } from "@/lib/supabase";

import { fetchEventNames } from "@/features/cubemeets/event-names";
import type { ListedCubemeet } from "@/features/cubemeets/list-cubemeets-api";
import { datesOf, locationOf } from "@/features/cubemeets/list-cubemeets-api";
import type { PageLoad } from "@/features/cubemeets/page-load";
import type { Attempt, RecordMarks, ResultRow } from "@/features/cubemeets/round-results-api";
import { FORMAT_ATTEMPTS, type RoundFormat } from "@/features/cubemeets/rounds-api";
import { toKind } from "@/features/cubemeets/kind";
import { listDay } from "@/features/cubemeets/when-text";
import { fetchProfileRecords, type ProfileRecordsData } from "@/features/records/records-api";

// A finished Cubemeet the person joined.
export type FinishedMeet = Pick<
  ListedCubemeet,
  "id" | "name" | "kind" | "isPrivate" | "dates" | "location"
> & {
  year: number;
  // What the person joined there, in catalog order.
  events: { code: string; name: string }[];
};

export type ProfileRound = {
  id: string;
  name: string;
  format: RoundFormat;
  row: ResultRow;
  marks: RecordMarks;
};

export type EventResults = {
  code: string;
  name: string;
  // Newest first, each with its last round first.
  meets: { id: string; name: string; rounds: ProfileRound[] }[];
};

export type ProfileTimes = {
  records: ProfileRecordsData;
  results: EventResults[];
  meets: FinishedMeet[];
};

async function fetchResults(profileId: string): Promise<EventResults[] | null> {
  const { data, error } = await supabase.rpc("list_profile_results", { p_profile_id: profileId });
  if (error || !data) return null;
  const events: EventResults[] = [];
  for (const row of data) {
    let event = events.find((item) => item.code === row.event_code);
    if (!event) {
      event = { code: row.event_code, name: row.event_name, meets: [] };
      events.push(event);
    }
    let meet = event.meets.find((item) => item.id === row.cubemeet_id);
    if (!meet) {
      meet = { id: row.cubemeet_id, name: row.cubemeet_name, rounds: [] };
      event.meets.push(meet);
    }
    const format = row.solve_format as RoundFormat;
    // The generated types mark every column as non-null, but several can be null.
    const single = row.single_pr_attempt as number | null;
    const marks: RecordMarks = new Map();
    if (single !== null) marks.set(single, "personal");
    if (row.average_pr) marks.set("average", "personal");
    meet.rounds.push({
      id: row.round_id,
      name: row.is_last_round ? "Final" : "Round " + row.round_number,
      format,
      marks,
      row: {
        profileId,
        name: "",
        avatarPath: null,
        attempts: (row.attempts ?? []) as unknown as Attempt[],
        required: FORMAT_ATTEMPTS[format],
        singleCs: row.single_cs as number | null,
        averageCs: row.average_cs as number | null,
        averageKind: row.average_kind as "time" | "dnf" | null,
        rank: row.place as number | null,
      },
    });
  }
  return events;
}

async function fetchFinishedMeets(profileId: string): Promise<FinishedMeet[] | null> {
  const [joined, names] = await Promise.all([
    supabase.rpc("list_profile_cubemeets", { p_profile_id: profileId }),
    fetchEventNames(),
  ]);
  if (joined.error || names === null) return null;

  return joined.data
    .map((row) => {
      const dates = datesOf(row);
      // Null when this person can't open it: a private one is named here, its place is not.
      const location = locationOf(row);
      // Without a date it stands on the day it was finished.
      const ended = row.finished_at.slice(0, 10);
      const day = listDay(dates, location.type === "online", true);
      return {
        // The generated types leave out what can be null.
        order: (row.end_date as string | null) ?? (row.start_date as string | null) ?? ended,
        meet: {
          id: row.id,
          name: row.name,
          kind: toKind(row.kind),
          isPrivate: row.is_private,
          dates,
          location,
          year: day?.fullYear ?? Number(ended.slice(0, 4)),
          events: names.filter(({ code }) => row.event_codes.includes(code)),
        },
      };
    })
    .sort(
      (one, other) =>
        other.meet.year - one.meet.year ||
        other.order.localeCompare(one.order) ||
        one.meet.id.localeCompare(other.meet.id),
    )
    .map(({ meet }) => meet);
}

// The three parts of a profile. They count finished Cubemeets only.
export async function fetchProfileTimes(profileId: string): Promise<PageLoad<ProfileTimes>> {
  const [records, results, meets] = await Promise.all([
    fetchProfileRecords(profileId),
    fetchResults(profileId),
    fetchFinishedMeets(profileId),
  ]);
  if (!records || !results || !meets) return { kind: "error" };
  return { kind: "ready", records, results, meets };
}
