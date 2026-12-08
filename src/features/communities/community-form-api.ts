import { supabase } from "@/lib/supabase";

import type { MembershipType } from "./communities-api";

// Limits from the database (communities_name_valid and communities_description_length).
export const NAME_MIN = 3;
export const NAME_MAX = 50;
export const DESCRIPTION_MAX = 300;

export const NAME_REQUIRED_MESSAGE = "Enter a name for your community.";
export const NAME_TOO_SHORT_MESSAGE = `Use at least ${NAME_MIN} characters.`;
const NAME_TAKEN_MESSAGE = "A community with this name already exists. Try another name.";
const NAME_CHARACTERS_MESSAGE = "Use letters, numbers, spaces and . , ' & - _ ! only.";
const DESCRIPTION_LENGTH_MESSAGE = `Keep the description to ${DESCRIPTION_MAX} characters or fewer.`;
const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const NOT_FOUND_MESSAGE = "This community no longer exists.";
const NOT_OWNER_MESSAGE = "Only the owner can change this community.";
const INVALID_MESSAGE = "Check the name and description and try again.";
export const SAVE_FAILED_MESSAGE = "Couldn\u2019t save. Check your connection and try again.";

// The same cleanup the database functions do before their checks: trim, and turn every run of
// spaces into one space.
export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

// Length checks only. Which characters are allowed is decided by the database (its letter test
// depends on the database locale), and a refused name comes back as an error on the Name field.
export function validateName(value: string): string | null {
  const name = normalizeName(value);
  if (name === "") return NAME_REQUIRED_MESSAGE;
  if (name.length < NAME_MIN) return NAME_TOO_SHORT_MESSAGE;
  return null;
}

// `field` says where to show the message: under the Name field, or in the form error above the
// button (null).
export type SaveResult =
  { ok: true; id: string } | { ok: false; field: "name" | null; message: string };

function failure(message: string, field: "name" | null = null): SaveResult {
  return { ok: false, field, message };
}

// The database functions raise errors whose message text is the code (SQLSTATE P0001); a bad
// field value gives SQLSTATE 23514 and the message names the constraint.
function mapSaveError(error: { message?: string | null }): SaveResult {
  const text = error.message ?? "";
  if (text.includes("name_taken")) return failure(NAME_TAKEN_MESSAGE, "name");
  if (text.includes("communities_name_valid")) return failure(NAME_CHARACTERS_MESSAGE, "name");
  if (text.includes("communities_description_length")) return failure(DESCRIPTION_LENGTH_MESSAGE);
  if (text.includes("not_signed_in")) return failure(SESSION_MESSAGE);
  if (text.includes("community_not_found")) return failure(NOT_FOUND_MESSAGE);
  if (text.includes("not_owner")) return failure(NOT_OWNER_MESSAGE);
  if (text.includes("invalid_argument")) return failure(INVALID_MESSAGE);
  return failure(SAVE_FAILED_MESSAGE);
}

// Creates a community and returns its id. A blank description is sent as an empty string; the
// function stores it as null.
export async function createCommunity(
  name: string,
  description: string,
  membershipType: MembershipType,
): Promise<SaveResult> {
  try {
    const { data, error } = await supabase.rpc("create_community", {
      p_name: normalizeName(name),
      p_description: description.trim(),
      p_membership_type: membershipType,
    });
    if (error) return mapSaveError(error);
    if (typeof data !== "string") return failure(SAVE_FAILED_MESSAGE);
    return { ok: true, id: data };
  } catch {
    return failure(SAVE_FAILED_MESSAGE);
  }
}

// Saves the name, description and join type of a community the person owns.
export async function updateCommunity(
  communityId: string,
  name: string,
  description: string,
  membershipType: MembershipType,
): Promise<SaveResult> {
  try {
    const { error } = await supabase.rpc("update_community", {
      p_community_id: communityId,
      p_name: normalizeName(name),
      p_description: description.trim(),
      p_membership_type: membershipType,
    });
    if (error) return mapSaveError(error);
    return { ok: true, id: communityId };
  } catch {
    return failure(SAVE_FAILED_MESSAGE);
  }
}
