import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

import type { DatesValue, Hm, Ymd } from "./dates-model";
import type { EventPlan } from "./event-plan";
import { toKind, type CubemeetKind } from "./kind";
import type { LocationType, LocationValue } from "./location-sheet";

// Database access for Cubemeets and drafts (Phase 5 slice 1). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9.

export type CubemeetStatus = "draft" | "upcoming" | "ongoing" | "concluded";

// The generated types mark every argument of save_cubemeet as required and non-null, but the
// function takes null for "no value" (a new draft, no date, no community). This is the same shape
// with null allowed; it is cast once, in saveCubemeet.
type SaveArgs = Database["public"]["Functions"]["save_cubemeet_plan"]["Args"];
type NullableArgs = { [K in keyof SaveArgs]: SaveArgs[K] | null };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const NAME_REQUIRED_MESSAGE = "Enter a name to continue.";
const NOT_OWNER_MESSAGE =
  "You can only add a Cubemeet to a community you own. Choose another community.";
const DRAFT_GONE_MESSAGE = "This draft no longer exists.";
const CUBEMEET_GONE_MESSAGE = "This Cubemeet can no longer be edited. Go back and check it.";
const DATES_ORDER_MESSAGE = "The end must be after the start. Check the dates.";
const LINK_MESSAGE = "Check the meeting link. It must start with https://.";
const KIND_LOCKED_MESSAGE =
  "It has started, so it can\u2019t change between Competitive and Casual.";
const INVALID_MESSAGE = "Check the details and try again.";
export const SAVE_FAILED_MESSAGE = "Couldn\u2019t save. Check your connection and try again.";
export const DELETE_FAILED_MESSAGE =
  "Couldn\u2019t delete the draft. Check your connection and try again.";

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function ymdText(date: Ymd): string {
  return String(date.y).padStart(4, "0") + "-" + pad2(date.m) + "-" + pad2(date.d);
}

function hmText(time: Hm): string {
  return pad2(time.h) + ":" + pad2(time.min);
}

// "2027-04-12" to a date, "10:00:00" to a time. Null stays null.
export function parseYmd(text: string | null): Ymd | null {
  if (!text) return null;
  const parts = text.split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return null;
  return { y: parts[0], m: parts[1], d: parts[2] };
}

export function parseHm(text: string | null): Hm | null {
  if (!text) return null;
  const parts = text.split(":").map(Number);
  if (parts.length < 2 || parts.some((part) => Number.isNaN(part))) return null;
  return { h: parts[0], min: parts[1] };
}

function toLocationType(value: string): LocationType {
  return value === "physical" || value === "online" ? value : "none";
}

export function toStatus(value: string): CubemeetStatus {
  return value === "upcoming" || value === "ongoing" || value === "concluded" ? value : "draft";
}

// ---- Saving ----

export type SaveInput = {
  // The draft to update, or null to create a new one.
  id: string | null;
  // True makes the Cubemeet live as Upcoming; false saves it as a draft.
  publish: boolean;
  // The step of the create flow (0 to 3), kept so a draft resumes where it was left.
  step: number;
  name: string;
  kind: CubemeetKind;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  communityId: string | null;
  // Its own switch. In a private community it is private either way.
  isPrivate: boolean;
  events: EventPlan[];
};

export type SaveCubemeetResult = { ok: true; id: string } | { ok: false; message: string };

function failure(message: string): SaveCubemeetResult {
  return { ok: false, message };
}

// The database functions raise errors whose message text is the code (SQLSTATE P0001); a bad field
// value gives SQLSTATE 23514 and the message names the constraint.
function mapSaveError(error: { message?: string | null }): SaveCubemeetResult {
  const text = error.message ?? "";
  if (text.includes("invalid_events") || text.includes("invalid_format")) {
    return failure("One of the events isn\u2019t available. Remove it and try again.");
  }
  if (text.includes("name_required")) return failure(NAME_REQUIRED_MESSAGE);
  if (text.includes("not_community_owner")) return failure(NOT_OWNER_MESSAGE);
  if (text.includes("draft_not_found")) return failure(DRAFT_GONE_MESSAGE);
  if (text.includes("cubemeet_not_found")) return failure(CUBEMEET_GONE_MESSAGE);
  if (text.includes("not_signed_in")) return failure(SESSION_MESSAGE);
  if (text.includes("kind_locked")) return failure(KIND_LOCKED_MESSAGE);
  if (text.includes("cubemeets_dates_order")) return failure(DATES_ORDER_MESSAGE);
  if (text.includes("cubemeets_link_valid")) return failure(LINK_MESSAGE);
  if (text.includes("cubemeets_") || text.includes("invalid_time_zone")) {
    return failure(INVALID_MESSAGE);
  }
  return failure(SAVE_FAILED_MESSAGE);
}

// Creates a draft, saves an existing draft, or publishes (see SaveInput). Returns the Cubemeet id.
export async function saveCubemeet(input: SaveInput): Promise<SaveCubemeetResult> {
  const { location, dates } = input;
  const args: NullableArgs = {
    p_id: input.id,
    p_publish: input.publish,
    p_draft_step: input.step,
    p_name: input.name.trim(),
    p_description: input.description.trim(),
    p_location_type: location.type,
    p_venue: location.venue.trim(),
    p_address: location.address.trim(),
    p_instructions: location.instructions.trim(),
    p_platform: location.platform.trim(),
    p_link: location.link.trim(),
    p_start_date: dates.startDate ? ymdText(dates.startDate) : null,
    p_start_time: dates.startTime ? hmText(dates.startTime) : null,
    p_end_date: dates.endDate ? ymdText(dates.endDate) : null,
    p_end_time: dates.endTime ? hmText(dates.endTime) : null,
    p_time_zone: dates.tzId,
    p_community_id: input.communityId,
    p_kind: input.kind,
    p_private: input.isPrivate,
    p_events: input.events.map((event) => ({
      code: event.code,
      formats: event.rounds.map((round) => round.format),
      settings: event.rounds.map((round) => ({
        method: round.rule.method,
        value: round.rule.value,
        spares: round.spares,
      })),
    })),
  };

  try {
    const { data, error } = await supabase.rpc("save_cubemeet_plan", args as SaveArgs);
    if (error) return mapSaveError(error);
    if (typeof data !== "string") return failure(SAVE_FAILED_MESSAGE);
    return { ok: true, id: data };
  } catch {
    return failure(SAVE_FAILED_MESSAGE);
  }
}

// ---- Editing a live Cubemeet ----

// Same idea as SaveArgs: the generated types make every argument non-null, but the function takes
// null for "no value" (no date, no community). Cast once, in updateCubemeet.
type UpdateArgs = Database["public"]["Functions"]["update_cubemeet"]["Args"];
type NullableUpdateArgs = { [K in keyof UpdateArgs]: UpdateArgs[K] | null };

export type UpdateInput = Omit<SaveInput, "id" | "publish" | "step" | "events"> & { id: string };

// Saves the changes to an Upcoming or Ongoing Cubemeet of the person (its creator). The status and
// the publish time do not change. Returns the Cubemeet id.
export async function updateCubemeet(input: UpdateInput): Promise<SaveCubemeetResult> {
  const { location, dates } = input;
  const args: NullableUpdateArgs = {
    p_id: input.id,
    p_name: input.name.trim(),
    p_description: input.description.trim(),
    p_location_type: location.type,
    p_venue: location.venue.trim(),
    p_address: location.address.trim(),
    p_instructions: location.instructions.trim(),
    p_platform: location.platform.trim(),
    p_link: location.link.trim(),
    p_start_date: dates.startDate ? ymdText(dates.startDate) : null,
    p_start_time: dates.startTime ? hmText(dates.startTime) : null,
    p_end_date: dates.endDate ? ymdText(dates.endDate) : null,
    p_end_time: dates.endTime ? hmText(dates.endTime) : null,
    p_time_zone: dates.tzId,
    p_community_id: input.communityId,
    p_kind: input.kind,
    p_private: input.isPrivate,
  };

  try {
    const { data, error } = await supabase.rpc("update_cubemeet", args as UpdateArgs);
    if (error) return mapSaveError(error);
    if (typeof data !== "string") return failure(SAVE_FAILED_MESSAGE);
    return { ok: true, id: data };
  } catch {
    return failure(SAVE_FAILED_MESSAGE);
  }
}

// The id of the signed-in person (the profile id equals the Auth id today), or null. Edit mode
// compares it with the creator of the Cubemeet.
export async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}

// ---- Deleting a draft ----

// ok: true means the draft is gone, or already was.
export type DeleteDraftResult = { ok: true } | { ok: false; message: string };

export async function deleteCubemeetDraft(id: string): Promise<DeleteDraftResult> {
  try {
    const { error } = await supabase.rpc("delete_cubemeet_draft", { p_id: id });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("draft_not_found")) return { ok: true };
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    return { ok: false, message: DELETE_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: DELETE_FAILED_MESSAGE };
  }
}

// ---- Starting, concluding and deleting a live Cubemeet (screen 13) ----

// ok: true means the action is done, or there is nothing left to do (see below).
export type ManageResult = { ok: true } | { ok: false };

// Runs one of the three functions. `doneCodes` are the database errors that mean "the page was
// out of date": the Cubemeet already has the new status, or it is already gone. They count as done
// so the page can reload and show the real state (trying again could never work).
async function runManage(
  call: () => PromiseLike<{ error: { message?: string | null } | null }>,
  doneCodes: string[],
): Promise<ManageResult> {
  try {
    const { error } = await call();
    if (!error) return { ok: true };
    const text = error.message ?? "";
    if (doneCodes.some((code) => text.includes(code))) return { ok: true };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

// Upcoming to Ongoing (the creator only).
export function startCubemeet(id: string): Promise<ManageResult> {
  return runManage(
    () => supabase.rpc("start_cubemeet", { p_id: id }),
    ["invalid_status", "cubemeet_not_found"],
  );
}

// Ongoing to Concluded, permanent (the creator only).
export function concludeCubemeet(id: string): Promise<ManageResult> {
  return runManage(
    () => supabase.rpc("conclude_cubemeet", { p_id: id }),
    ["invalid_status", "cubemeet_not_found"],
  );
}

// Removes a published Cubemeet for good, Concluded ones included (the creator only). A Cubemeet
// that is already gone counts as deleted.
export function deleteCubemeet(id: string): Promise<ManageResult> {
  return runManage(() => supabase.rpc("delete_cubemeet", { p_id: id }), ["cubemeet_not_found"]);
}

// ---- Reading one Cubemeet ----

// Only the status, for screens that show one part of a Cubemeet. Null when it could not be read.
export async function fetchStatus(id: string): Promise<CubemeetStatus | null> {
  try {
    const { data, error } = await supabase
      .from("cubemeets")
      .select("status")
      .eq("id", id)
      .maybeSingle();
    return error || !data ? null : toStatus(data.status);
  } catch {
    return null;
  }
}

// The community a Cubemeet belongs to.
export type CubemeetCommunity = { id: string; name: string; isPrivate: boolean };

export type CubemeetRecord = {
  id: string;
  creatorId: string;
  status: CubemeetStatus;
  kind: CubemeetKind;
  name: string;
  description: string;
  location: LocationValue;
  dates: DatesValue;
  community: CubemeetCommunity | null;
  // Its own switch, and whether it is private at all: everything in a private community is.
  ownPrivate: boolean;
  isPrivate: boolean;
  // The creator (the first organizer). Null when the profile cannot be read.
  creator: { id: string; name: string; avatarPath: string | null } | null;
  draftStep: number;
  updatedAt: string;
};

export type FetchCubemeetResult =
  { ok: true; cubemeet: CubemeetRecord } | { ok: false; notFound: boolean };

// Reads one Cubemeet (a published one, or a draft of the person). A draft of someone else reads
// as not found, because the database does not show it.
export async function fetchCubemeet(id: string): Promise<FetchCubemeetResult> {
  try {
    const { data: row, error } = await supabase
      .from("cubemeets")
      .select(
        "id, creator_id, status, kind, is_private, name, description, location_type, venue, address, instructions, platform, link, start_date, start_time, end_date, end_time, time_zone, community_id, draft_step, updated_at, communities(id, name, membership_type), profiles!cubemeets_creator_id_fkey(id, display_name, avatar_path)",
      )
      .eq("id", id)
      .maybeSingle();
    if (error) return { ok: false, notFound: false };
    if (!row) return { ok: false, notFound: true };

    let community: CubemeetCommunity | null = null;
    if (row.communities) {
      const { id: communityId, name, membership_type } = row.communities;
      community = { id: communityId, name, isPrivate: membership_type === "private" };
    } else if (row.community_id !== null) {
      // The database hides a private one from people outside it, for example an organizer.
      community = { id: row.community_id, name: "Private community", isPrivate: true };
    }

    return {
      ok: true,
      cubemeet: {
        id: row.id,
        creatorId: row.creator_id,
        status: toStatus(row.status),
        kind: toKind(row.kind),
        name: row.name,
        description: row.description ?? "",
        location: {
          type: toLocationType(row.location_type),
          venue: row.venue ?? "",
          address: row.address ?? "",
          instructions: row.instructions ?? "",
          platform: row.platform ?? "",
          link: row.link ?? "",
        },
        dates: {
          startDate: parseYmd(row.start_date),
          startTime: parseHm(row.start_time),
          endDate: parseYmd(row.end_date),
          endTime: parseHm(row.end_time),
          // The saved end is final: it must not follow the start again.
          endEdited: true,
          tzId: row.time_zone,
        },
        community,
        ownPrivate: row.is_private,
        isPrivate: row.is_private || community?.isPrivate === true,
        creator: row.profiles
          ? {
              id: row.profiles.id,
              name: row.profiles.display_name,
              avatarPath: row.profiles.avatar_path,
            }
          : null,
        draftStep: row.draft_step,
        updatedAt: row.updated_at,
      },
    };
  } catch {
    return { ok: false, notFound: false };
  }
}

// ---- Communities the person may attach a Cubemeet to ----

export type OwnedCommunity = CubemeetCommunity & { memberCount: number };

export type OwnedCommunitiesResult = { ok: true; items: OwnedCommunity[] } | { ok: false };

// How many members a community has (requests do not count), or null.
export async function fetchMemberCount(communityId: string): Promise<number | null> {
  try {
    const { count, error } = await supabase
      .from("community_members")
      .select("*", { count: "exact", head: true })
      .eq("community_id", communityId)
      .eq("status", "member");
    return error ? null : count;
  } catch {
    return null;
  }
}

// The communities the person owns (today only the owner may attach a Cubemeet), sorted by name,
// with the number of members (pending requests do not count).
export async function fetchOwnedCommunities(): Promise<OwnedCommunitiesResult> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return { ok: false };

    const { data, error } = await supabase
      .from("communities")
      .select("id, name, membership_type, community_members(count)")
      .eq("owner_id", userId)
      .eq("community_members.status", "member")
      .order("name");
    if (error || !data) return { ok: false };

    return {
      ok: true,
      items: data.map((row) => ({
        id: row.id,
        name: row.name,
        isPrivate: row.membership_type === "private",
        memberCount: row.community_members[0]?.count ?? 1,
      })),
    };
  } catch {
    return { ok: false };
  }
}
