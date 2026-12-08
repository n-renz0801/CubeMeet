import { supabase } from "@/lib/supabase";

// One person in the Join requests or Members group.
export type PersonRow = {
  userId: string;
  displayName: string;
  username: string;
  // Path of the profile picture in the avatars bucket, or null when the person has none.
  avatarPath: string | null;
};

export type CommunityPeopleData = {
  // Pending requests, oldest first.
  requests: PersonRow[];
  // Members, earliest first. The screen moves the owner to the top.
  members: PersonRow[];
};

export type LoadPeopleResult = { ok: true; people: CommunityPeopleData } | { ok: false };

export const PEOPLE_FAILED_MESSAGE =
  "Couldn\u2019t load the members. Check your connection and try again.";

// The embedded `profiles` value is one object, or null when the account is deleted and the
// policy hides the row. Arrays are accepted too, so a change in the generated shape cannot crash.
function profileOf(
  profile: unknown,
): { displayName: string; username: string; avatarPath: string | null } | null {
  const one = Array.isArray(profile) ? profile[0] : profile;
  if (one && typeof one === "object" && "display_name" in one && "username" in one) {
    if (typeof one.display_name === "string" && typeof one.username === "string") {
      const avatarPath =
        "avatar_path" in one && typeof one.avatar_path === "string" ? one.avatar_path : null;
      return { displayName: one.display_name, username: one.username, avatarPath };
    }
  }
  return null;
}

// Reads every member and pending request of one community in a single query. There is no paging
// (approved design); the hosted API max rows setting is believed to be 1000, so a community with
// more rows than that would show a cut-off list. Rows whose profile comes back null are skipped.
export async function loadCommunityPeople(communityId: string): Promise<LoadPeopleResult> {
  try {
    const { data, error } = await supabase
      .from("community_members")
      .select("user_id, status, profiles(display_name, username, avatar_path)")
      .eq("community_id", communityId)
      .in("status", ["member", "pending"])
      .order("created_at", { ascending: true });

    if (error || !data) {
      return { ok: false };
    }

    const requests: PersonRow[] = [];
    const members: PersonRow[] = [];
    for (const row of data) {
      const profile = profileOf(row.profiles);
      if (!profile) continue;
      const person: PersonRow = { userId: row.user_id, ...profile };
      if (row.status === "pending") {
        requests.push(person);
      } else if (row.status === "member") {
        members.push(person);
      }
    }
    return { ok: true, people: { requests, members } };
  } catch {
    return { ok: false };
  }
}
