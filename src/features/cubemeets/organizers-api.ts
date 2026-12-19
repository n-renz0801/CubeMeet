import { supabase } from "@/lib/supabase";

// Database access for the organizers of a Cubemeet (screen 15). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9, "Screen 15 database rules".

export type OrganizerPerson = {
  id: string;
  name: string;
  username: string;
  avatarPath: string | null;
};

// Same limit as the database (creator included).
export const MAX_ORGANIZERS = 50;

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const LIMIT_MESSAGE = "This Cubemeet already has 50 organizers.";
const USER_GONE_MESSAGE = "This person can no longer be added.";
const CONCLUDED_MESSAGE = "Organizers can\u2019t be changed after this Cubemeet is concluded.";
const CUBEMEET_GONE_MESSAGE = "This Cubemeet is no longer available. Go back and check it.";
export const APPOINT_FAILED_MESSAGE =
  "Couldn\u2019t add this organizer. Check your connection and try again.";

// ---- Reading the organizers ----

export type OrganizersResult = { ok: true; items: OrganizerPerson[] } | { ok: false };

// Every organizer of a Cubemeet, the creator first (the creator has the oldest row), then in the
// order they were appointed. A profile that can no longer be read (a deleted account) shows as
// "Deleted User" with no username.
export async function fetchOrganizers(cubemeetId: string): Promise<OrganizersResult> {
  try {
    const { data, error } = await supabase
      .from("cubemeet_organizers")
      .select(
        "profile_id, created_at, profiles!cubemeet_organizers_profile_id_fkey(id, display_name, username, avatar_path)",
      )
      .eq("cubemeet_id", cubemeetId)
      .order("created_at", { ascending: true });
    if (error || !data) return { ok: false };

    return {
      ok: true,
      items: data.map((row) =>
        row.profiles
          ? {
              id: row.profiles.id,
              name: row.profiles.display_name,
              username: row.profiles.username ?? "",
              avatarPath: row.profiles.avatar_path,
            }
          : { id: row.profile_id, name: "Deleted User", username: "", avatarPath: null },
      ),
    };
  } catch {
    return { ok: false };
  }
}

// ---- Appointing and removing (the creator only) ----

// ok: true means the person is an organizer now (or already was).
export type AppointResult = { ok: true } | { ok: false; message: string };

export async function appointOrganizer(cubemeetId: string, userId: string): Promise<AppointResult> {
  try {
    const { error } = await supabase.rpc("appoint_organizer", {
      p_cubemeet_id: cubemeetId,
      p_user_id: userId,
    });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("already_organizer")) return { ok: true };
    if (text.includes("organizer_limit_reached")) return { ok: false, message: LIMIT_MESSAGE };
    if (text.includes("user_not_found")) return { ok: false, message: USER_GONE_MESSAGE };
    if (text.includes("invalid_status")) return { ok: false, message: CONCLUDED_MESSAGE };
    if (text.includes("cubemeet_not_found")) return { ok: false, message: CUBEMEET_GONE_MESSAGE };
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    return { ok: false, message: APPOINT_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: APPOINT_FAILED_MESSAGE };
  }
}

// ok: true means the person is no longer an organizer (or never was).
export type RemoveOrganizerResult = { ok: true } | { ok: false };

export async function removeOrganizer(
  cubemeetId: string,
  userId: string,
): Promise<RemoveOrganizerResult> {
  try {
    const { error } = await supabase.rpc("remove_organizer", {
      p_cubemeet_id: cubemeetId,
      p_user_id: userId,
    });
    if (!error) return { ok: true };
    if ((error.message ?? "").includes("not_organizer")) return { ok: true };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}
