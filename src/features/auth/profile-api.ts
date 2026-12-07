import { supabase } from "@/lib/supabase";

export type OwnProfile = {
  // Null only for a deleted account, which cannot be signed in.
  username: string | null;
  displayName: string;
};

export const PROFILE_LOAD_FAILED_MESSAGE =
  "We couldn't load your profile. Check your connection and try again.";
export const LOG_OUT_FAILED_MESSAGE = "We couldn't log you out. Try again.";

// Reads the signed-in person's own row. RLS lets a logged-in user read profiles that are not
// marked deleted. Returns null when the read fails or the row is missing, so the screen can
// show one retry state for both.
export async function fetchOwnProfile(userId: string): Promise<OwnProfile | null> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("username, display_name")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return { username: data.username, displayName: data.display_name };
  } catch {
    return null;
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
