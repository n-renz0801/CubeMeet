import { supabase } from "@/lib/supabase";

import { fetchRoundResults } from "./round-results-api";

// Adding people to a round, removing them (Phase 8 slice 8c) and resetting solves (8d). The database decides who may.

export type Addable = { id: string; name: string; username: string; avatarPath: string | null };

const PAGE = 100;
const MAX_PAGES = 50;

// People registered for the round's event who are not in the round yet, by display name.
// Null when anything fails to load.
export async function fetchAddable(
  cubemeetId: string,
  eventCode: string,
  roundId: string,
): Promise<Addable[] | null> {
  try {
    const results = await fetchRoundResults(roundId);
    if (!results.ok) return null;
    const inRound = new Set(results.rows.map((row) => row.profileId));
    const found: Addable[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const { data, error } = await supabase.rpc("list_cubemeet_participants", {
        p_cubemeet_id: cubemeetId,
        p_limit: PAGE,
        p_offset: page * PAGE,
      });
      if (error || !data) return null;
      for (const row of data) {
        if (row.event_codes.includes(eventCode) && !inRound.has(row.profile_id)) {
          found.push({
            id: row.profile_id,
            name: row.display_name,
            username: row.username ?? "",
            avatarPath: row.avatar_path as string | null,
          });
        }
      }
      if (data.length < PAGE) break;
    }
    return found;
  } catch {
    return null;
  }
}

// `stale: true` means the screen was out of date, so the caller should read everything again.
export type EntryResult = { ok: true } | { ok: false; message: string; stale: boolean };

const FAILED = "Couldn\u2019t save. Check your connection and try again.";

const MESSAGES: [string, string][] = [
  ["not_registered_for_event", "This person isn\u2019t registered for this event."],
  ["not_in_round", "This person isn\u2019t in this round any more."],
  ["round_not_started", "This round hasn\u2019t started yet."],
  ["round_not_found", "This round isn\u2019t there any more."],
  ["event_ended", "This event has ended."],
  ["invalid_status", "This Cubemeet can\u2019t be changed any more."],
  ["cubemeet_not_found", "You can\u2019t change this round."],
  ["not_signed_in", "Your session ended. Log in again and try once more."],
];

const RESET_FAILED = "Couldn\u2019t reset. Check your connection and try again.";

function failFrom(text: string, fallback = FAILED): EntryResult {
  const found = MESSAGES.find(([code]) => text.includes(code));
  return { ok: false, message: found ? found[1] : fallback, stale: found !== undefined };
}

export async function addRoundEntry(roundId: string, profileId: string): Promise<EntryResult> {
  try {
    const { error } = await supabase.rpc("add_round_entry", {
      p_round_id: roundId,
      p_profile_id: profileId,
    });
    return error ? failFrom(error.message ?? "") : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}

// Also deletes the person's solves in the round.
export async function removeRoundEntry(roundId: string, profileId: string): Promise<EntryResult> {
  try {
    const { error } = await supabase.rpc("remove_round_entry", {
      p_round_id: roundId,
      p_profile_id: profileId,
    });
    return error ? failFrom(error.message ?? "") : { ok: true };
  } catch {
    return { ok: false, message: FAILED, stale: false };
  }
}

// Deletes all of one person's solves in the round. They stay in the round.
export async function resetPersonSolves(roundId: string, profileId: string): Promise<EntryResult> {
  try {
    const { error } = await supabase.rpc("reset_person_solves", {
      p_round_id: roundId,
      p_profile_id: profileId,
    });
    return error ? failFrom(error.message ?? "", RESET_FAILED) : { ok: true };
  } catch {
    return { ok: false, message: RESET_FAILED, stale: false };
  }
}

// Deletes every solve in the round. Everyone stays in the round.
export async function resetRoundSolves(roundId: string): Promise<EntryResult> {
  try {
    const { error } = await supabase.rpc("reset_round_solves", { p_round_id: roundId });
    return error ? failFrom(error.message ?? "", RESET_FAILED) : { ok: true };
  } catch {
    return { ok: false, message: RESET_FAILED, stale: false };
  }
}
