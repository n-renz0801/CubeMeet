import { supabase } from "@/lib/supabase";

import type { FriendAction, Relationship } from "./people-api";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A person as the Friends screen shows them: a row of the profiles table.
export type Person = {
  id: string;
  displayName: string;
  username: string | null;
  avatarPath: string | null;
};

// A search result also says how the signed-in person stands with that person.
export type SearchPerson = Person & { relationship: Relationship };

export type FriendsOverview = {
  // Requests other people sent to you.
  received: Person[];
  // Requests you sent.
  sent: Person[];
  friends: Person[];
};

export type SearchResult = { ok: true; people: SearchPerson[] } | { ok: false };

const PROFILE_COLUMNS = "id, display_name, username, avatar_path";
// Up to this many ids go into one filter, so the request address never gets too long.
const CHUNK_SIZE = 100;
const SEARCH_LIMIT = 30;

type ProfileRow = {
  id: string;
  display_name: string;
  username: string | null;
  avatar_path: string | null;
};

function toPerson(row: ProfileRow): Person {
  return {
    id: row.id,
    displayName: row.display_name,
    username: row.username,
    avatarPath: row.avatar_path,
  };
}

// Alphabetical by display name, ignoring case and accents; the id breaks ties.
export function compareByName(a: Person, b: Person): number {
  const byName = a.displayName.localeCompare(b.displayName, undefined, { sensitivity: "base" });
  return byName !== 0 ? byName : a.id.localeCompare(b.id);
}

// Loads the profiles of the given people (a deleted account has no visible profile and is left
// out). Returns null when any query fails.
async function fetchProfiles(ids: string[]): Promise<Map<string, Person> | null> {
  const unique = Array.from(new Set(ids));
  const chunks: string[][] = [];
  for (let start = 0; start < unique.length; start += CHUNK_SIZE) {
    chunks.push(unique.slice(start, start + CHUNK_SIZE));
  }
  const results = await Promise.all(
    chunks.map((chunk) =>
      supabase.from("profiles").select(PROFILE_COLUMNS).in("id", chunk).is("deleted_at", null),
    ),
  );
  const found = new Map<string, Person>();
  for (const result of results) {
    if (result.error) return null;
    for (const row of result.data ?? []) found.set(row.id, toPerson(row));
  }
  return found;
}

// Loads everything the Friends screen shows when the search field is empty: the requests you
// received, the requests you sent and your friends, each sorted by name. Row level security shows
// every logged-in user the accepted friendships and only the two people involved a pending one;
// the filter keeps just your own rows. Returns null when anything fails. A person whose account
// was deleted is left out of every list.
export async function fetchFriendsOverview(userId: string): Promise<FriendsOverview | null> {
  // The id comes from the session; checking it keeps it safe to put into the filter text.
  if (!UUID.test(userId)) return null;

  const { data, error } = await supabase
    .from("friendships")
    .select("requester_id, addressee_id, status")
    .or("requester_id.eq." + userId + ",addressee_id.eq." + userId);
  if (error) return null;

  const receivedIds: string[] = [];
  const sentIds: string[] = [];
  const friendIds: string[] = [];
  for (const row of data ?? []) {
    const otherId = row.requester_id === userId ? row.addressee_id : row.requester_id;
    if (row.status === "accepted") friendIds.push(otherId);
    else if (row.addressee_id === userId) receivedIds.push(otherId);
    else sentIds.push(otherId);
  }

  const profiles = await fetchProfiles([...receivedIds, ...sentIds, ...friendIds]);
  if (!profiles) return null;

  function pick(ids: string[]): Person[] {
    return ids
      .flatMap((id) => {
        const person = profiles?.get(id);
        return person ? [person] : [];
      })
      .sort(compareByName);
  }

  return { received: pick(receivedIds), sent: pick(sentIds), friends: pick(friendIds) };
}

type SearchRow = {
  id: string;
  username: string | null;
  display_name: string;
  avatar_path: string | null;
  relationship: string;
};

function toRelationship(value: string): Relationship {
  if (value === "friends" || value === "request_sent" || value === "request_received") return value;
  return "none";
}

// Searches people by username or display name with the database function `search_users` (at
// least 2 characters, never returns you or a deleted account, at most SEARCH_LIMIT rows, best
// match first).
export async function searchPeople(term: string): Promise<SearchResult> {
  try {
    const { data, error } = await supabase.rpc("search_users", {
      p_search: term,
      p_limit: SEARCH_LIMIT,
    });
    if (error) return { ok: false };
    const rows = (data ?? []) as unknown as SearchRow[];
    return {
      ok: true,
      people: rows.map((row) => ({
        id: row.id,
        displayName: row.display_name,
        username: row.username,
        avatarPath: row.avatar_path,
        relationship: toRelationship(row.relationship),
      })),
    };
  } catch {
    return { ok: false };
  }
}

// What the lists look like after a friend action that the database accepted, so the screen
// changes at once. The screen still reloads the real lists right after.
export function applyFriendAction(
  data: FriendsOverview,
  action: FriendAction,
  person: Person,
): FriendsOverview {
  const without = (list: Person[]) => list.filter((entry) => entry.id !== person.id);
  switch (action) {
    case "accept":
      return {
        received: without(data.received),
        sent: data.sent,
        friends: [...without(data.friends), person].sort(compareByName),
      };
    case "decline":
      return { ...data, received: without(data.received) };
    case "cancel":
      return { ...data, sent: without(data.sent) };
    case "send":
      return { ...data, sent: [...without(data.sent), person].sort(compareByName) };
    case "unfriend":
      return { ...data, friends: without(data.friends) };
  }
}

export type PersonFriendsResult =
  { kind: "ok"; displayName: string; people: Person[] } | { kind: "not_found" } | { kind: "error" };

// Loads every accepted friend of ONE person (the See all friends screen), sorted by name. Row
// level security shows accepted friendships to every logged-in user. A friend whose account was
// deleted is left out. A person who is missing or deleted gives "not_found". The friendships query
// returns at most the default 1000 rows.
export async function fetchFriendsOf(personId: string): Promise<PersonFriendsResult> {
  // The id comes from the address of the screen; checking it keeps it safe to put into the filter.
  if (!UUID.test(personId)) return { kind: "not_found" };
  try {
    const profile = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", personId)
      .is("deleted_at", null)
      .maybeSingle();
    if (profile.error) return { kind: "error" };
    if (!profile.data) return { kind: "not_found" };

    const { data, error } = await supabase
      .from("friendships")
      .select("requester_id, addressee_id")
      .eq("status", "accepted")
      .or("requester_id.eq." + personId + ",addressee_id.eq." + personId);
    if (error) return { kind: "error" };

    const ids = Array.from(
      new Set(
        (data ?? []).map((row) =>
          row.requester_id === personId ? row.addressee_id : row.requester_id,
        ),
      ),
    );
    const profiles = await fetchProfiles(ids);
    if (!profiles) return { kind: "error" };

    const people = ids
      .flatMap((id) => {
        const person = profiles.get(id);
        return person ? [person] : [];
      })
      .sort(compareByName);
    return { kind: "ok", displayName: profile.data.display_name, people };
  } catch {
    return { kind: "error" };
  }
}
