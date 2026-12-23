import { supabase } from "@/lib/supabase";

export type ProfileStatistics = {
  cubemeets: number;
  events: number;
  rounds: number;
  solves: number;
};

export type RecordDetail = {
  valueCs: number;
  cubemeetId: string;
  cubemeetName: string;
  roundNumber: number;
  achievedAt: string;
};

export type PersonalRecord = {
  code: string;
  name: string;
  single: RecordDetail | null;
  average: RecordDetail | null;
};

export type CommunityRecord = {
  communityId: string;
  communityName: string;
  code: string;
  eventName: string;
  type: "single" | "average";
  valueCs: number;
};

export type ProfileRecordsData = {
  statistics: ProfileStatistics;
  personal: PersonalRecord[];
  community: CommunityRecord[];
};

export const RECORDS_FAILED_MESSAGE =
  "We couldn't load statistics and records. Check your connection and try again.";

// Everything comes from the database functions of Phase 12, which count concluded Cubemeets only.
// Returns null when any read fails, so the screen shows one retry state.
export async function fetchProfileRecords(userId: string): Promise<ProfileRecordsData | null> {
  try {
    const args = { p_profile_id: userId };
    const [statistics, personal, community, catalog] = await Promise.all([
      supabase.rpc("get_profile_statistics", args),
      supabase.rpc("list_personal_records", args),
      supabase.rpc("list_profile_community_records", args),
      supabase.from("event_catalog").select("code, name"),
    ]);
    if (statistics.error || personal.error || community.error || catalog.error) return null;
    const totals = statistics.data[0];
    if (!totals) return null;

    const names = new Map(catalog.data.map((event) => [event.code, event.name]));

    // The database returns the events in catalog order, single before average.
    const byEvent = new Map<string, PersonalRecord>();
    for (const row of personal.data) {
      const record = byEvent.get(row.event_code) ?? {
        code: row.event_code,
        name: names.get(row.event_code) ?? row.event_code,
        single: null,
        average: null,
      };
      record[row.record_type === "average" ? "average" : "single"] = {
        valueCs: row.value_cs,
        cubemeetId: row.cubemeet_id,
        cubemeetName: row.cubemeet_name,
        roundNumber: row.round_number,
        achievedAt: row.achieved_at,
      };
      byEvent.set(row.event_code, record);
    }

    return {
      statistics: {
        cubemeets: totals.cubemeets,
        events: totals.events,
        rounds: totals.rounds,
        solves: totals.completed_solves,
      },
      personal: [...byEvent.values()],
      community: community.data.map((row) => ({
        communityId: row.community_id,
        communityName: row.community_name,
        code: row.event_code,
        eventName: names.get(row.event_code) ?? row.event_code,
        type: row.record_type === "average" ? "average" : "single",
        valueCs: row.value_cs,
      })),
    };
  } catch {
    return null;
  }
}

export type CommunityHolder = {
  profileId: string;
  holderName: string;
  code: string;
  eventName: string;
  type: "single" | "average";
  valueCs: number;
  cubemeetId: string;
};

// The current records of one community, in catalog order, single before average. A tie in the
// same round gives one row per holder. Returns null when a read fails.
export async function fetchCommunityRecords(
  communityId: string,
): Promise<CommunityHolder[] | null> {
  try {
    const [records, catalog] = await Promise.all([
      supabase.rpc("list_community_records", { p_community_id: communityId }),
      supabase.from("event_catalog").select("code, name"),
    ]);
    if (records.error || catalog.error) return null;
    const names = new Map(catalog.data.map((event) => [event.code, event.name]));

    return records.data.map((row) => ({
      profileId: row.profile_id,
      holderName: row.display_name,
      code: row.event_code,
      eventName: names.get(row.event_code) ?? row.event_code,
      type: row.record_type === "average" ? "average" : "single",
      valueCs: row.value_cs,
      cubemeetId: row.cubemeet_id,
    }));
  } catch {
    return null;
  }
}

// 12.34, 1:02.45, and whole seconds from 10 minutes (the database already rounds those).
export function formatRecordTime(cs: number): string {
  const minutes = Math.floor(cs / 6000);
  const seconds = (cs % 6000) / 100;
  if (cs >= 60000) return `${minutes}:${String(Math.floor(seconds)).padStart(2, "0")}`;
  if (minutes === 0) return seconds.toFixed(2);
  return `${minutes}:${seconds.toFixed(2).padStart(5, "0")}`;
}

export function formatRecordDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
