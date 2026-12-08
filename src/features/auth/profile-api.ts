import { supabase } from "@/lib/supabase";

export type OwnProfile = {
  // Null only for a deleted account, which cannot be signed in.
  username: string | null;
  displayName: string;
  // Null when the person has not written a bio.
  bio: string | null;
  // ISO timestamp of when the profile was created.
  createdAt: string;
  // File path in the avatars bucket. Null when there is no picture.
  avatarPath: string | null;
};

// Same limits as the profiles table constraints (display name 1 to 40, bio up to 300).
export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 300;

export const PROFILE_LOAD_FAILED_MESSAGE =
  "We couldn't load your profile. Check your connection and try again.";
export const PROFILE_SAVE_FAILED_MESSAGE =
  "We couldn't save your changes. Check your connection and try again.";
export const DISPLAY_NAME_REQUIRED_MESSAGE = "Enter a display name.";
export const LOG_OUT_FAILED_MESSAGE = "We couldn't log you out. Try again.";
export const SIGN_OUT_OTHERS_FAILED_MESSAGE =
  "We couldn't sign out your other devices. Check your connection and try again.";
export const SIGN_OUT_OTHERS_DONE_MESSAGE = "Signed out of other devices.";

// Reads the signed-in person's own row. RLS lets a logged-in user read profiles that are not
// marked deleted. Returns null when the read fails or the row is missing, so the screen can
// show one retry state for both.
export async function fetchOwnProfile(userId: string): Promise<OwnProfile | null> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("username, display_name, bio, created_at, avatar_path")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      username: data.username,
      displayName: data.display_name,
      bio: data.bio,
      createdAt: data.created_at,
      avatarPath: data.avatar_path,
    };
  } catch {
    return null;
  }
}

// "Joined December 2026". Null when the date cannot be read, so the screen leaves the line out.
export function formatJoined(createdAt: string): string | null {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  const monthAndYear = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return `Joined ${monthAndYear}`;
}

// Returns an error message, or null when the display name can be saved.
export function validateDisplayName(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return DISPLAY_NAME_REQUIRED_MESSAGE;
  if (trimmed.length > DISPLAY_NAME_MAX) {
    return `Use ${DISPLAY_NAME_MAX} characters or fewer.`;
  }
  return null;
}

// A bio with only spaces is saved as no bio.
export function normalizeBio(raw: string): string | null {
  const trimmed = raw.trim();
  return trimmed.length === 0 ? null : trimmed;
}

// Saves the display name and bio of the signed-in person. It changes only these two columns
// (the picture is saved in avatar-api.ts), and RLS limits the update to the person's own row. A blocked update
// matches zero rows without an error, so the result must contain exactly one row.
export async function updateOwnProfile(
  userId: string,
  input: { displayName: string; bio: string | null },
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .update({ display_name: input.displayName, bio: input.bio })
      .eq("id", userId)
      .select("id");
    return !error && data !== null && data.length === 1;
  } catch {
    return false;
  }
}

// Signs out THIS device only. The scope is passed explicitly because the default signs out
// every device. The auth provider notices the change and the Profile tab switches by itself.
export async function logOutThisDevice(): Promise<boolean> {
  try {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    return !error;
  } catch {
    return false;
  }
}

// Ends every OTHER session of this account and keeps this one. No sign-out event fires on
// this device. A failure returns an error and changes nothing. Another device can keep working
// until its short-lived access token expires, because an access token cannot be revoked.
export async function signOutOtherDevices(): Promise<boolean> {
  try {
    const { error } = await supabase.auth.signOut({ scope: "others" });
    return !error;
  } catch {
    return false;
  }
}
