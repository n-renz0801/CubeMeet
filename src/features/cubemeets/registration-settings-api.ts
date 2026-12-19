import { supabase } from "@/lib/supabase";

import type { ManualOverride } from "./registration-api";

// Saving the registration settings of a Cubemeet (Phase 6 slice 6c). One database call,
// `update_registration_settings`. The rules are in docs/DECISIONS_AND_OPEN_ITEMS.md, section 9.

export type SettingsResult = { ok: true } | { ok: false; message: string };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const SAVE_FAILED_MESSAGE = "Couldn\u2019t save. Check your connection and try again.";
const NOT_ALLOWED_MESSAGE = "You can no longer change these settings.";
const CONCLUDED_MESSAGE = "This Cubemeet is concluded, so registration can\u2019t be changed.";
const CAPACITY_MESSAGE = "Enter a limit of 1 or more.";

function fail(message: string): SettingsResult {
  return { ok: false, message };
}

// `capacity` null means no limit, `deadline` null means no deadline, `override` null follows the
// rules. The generated types mark every argument as required and non-null, but the function
// accepts null for these three, so the arguments are cast.
export async function updateRegistrationSettings(
  cubemeetId: string,
  capacity: number | null,
  deadline: Date | null,
  override: ManualOverride | null,
): Promise<SettingsResult> {
  try {
    const args = {
      p_cubemeet_id: cubemeetId,
      p_capacity: capacity,
      p_deadline: deadline === null ? null : deadline.toISOString(),
      p_override: override,
    };
    const { error } = await supabase.rpc("update_registration_settings", args as never);
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("invalid_capacity")) return fail(CAPACITY_MESSAGE);
    if (text.includes("invalid_status")) return fail(CONCLUDED_MESSAGE);
    if (text.includes("cubemeet_not_found")) return fail(NOT_ALLOWED_MESSAGE);
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(SAVE_FAILED_MESSAGE);
  } catch {
    return fail(SAVE_FAILED_MESSAGE);
  }
}
