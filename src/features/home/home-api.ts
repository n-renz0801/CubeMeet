import { fetchOwnProfile } from "@/features/auth/profile-api";
import { fetchPublicCubemeet } from "@/features/cubemeets/public-cubemeet-api";
import type { DatesValue } from "@/features/cubemeets/dates-model";
import { toKind } from "@/features/cubemeets/kind";
import type { LocationValue } from "@/features/cubemeets/location-sheet";
import {
  datesOf,
  fetchCubemeetsPage,
  locationOf,
  toListedStatus,
  type ListedCubemeet,
} from "@/features/cubemeets/list-cubemeets-api";
import { supabase } from "@/lib/supabase";

import { NOBODY, type CubeMe, type CubePerson } from "./people-cube";

// Everything Home shows, read in one go. The database decides which Cubemeet belongs on the stage
// (`list_home_cubemeets`): the first row. Someone without an account reads the public list, where the
// same order is made here, and nothing about people comes back.

export type LiveRound = { event: string; eventName: string; round: string; first: boolean };

export type MyRound = {
  id: string;
  event: string;
  eventName: string;
  round: string;
  solves: number;
  required: number;
};

// Why a Cubemeet is on Home, most important first (docs/SCREENS.md, page 2).
export type Place = "waits" | "in" | "joinable" | "closed" | "ended" | "next" | "open";
const PLACES: Place[] = ["waits", "in", "joinable", "closed", "ended", "next", "open"];

export type HomeMeet = ListedCubemeet & {
  place: Place;
  finishedAt: string | null;
  deadline: string | null;
  liveRounds: LiveRound[];
  myRound: MyRound | null;
  // How you did, once it ended.
  came: { eventName: string; place: number } | null;
  // Null without an account.
  people: CubePerson[] | null;
};

// How you stand with someone you met. asked: you asked them. asks: they asked you.
export type Tie = "none" | "asked" | "asks" | "friend";
export type MetPerson = CubePerson & { tie: Tie };

type LatelyBase = { key: string; meetId: string; meetName: string; at: string };
export type LatelyRecord = LatelyBase & {
  kind: "record";
  event: string;
  eventName: string;
  type: "single" | "average";
  cs: number;
  community: string;
  person: CubePerson;
};
export type LatelyPodium = LatelyBase & {
  kind: "podium";
  event: string;
  eventName: string;
  people: (CubePerson & { place: number })[];
};
export type LatelyFriends = LatelyBase & {
  kind: "friends";
  people: CubePerson[];
  // All friends who are in it.
  count: number;
  dates: DatesValue;
  location: LocationValue;
  // You counted yourself in a moment ago.
  isIn: boolean;
};
// What happened, newest first. The database writes it (`list_home_lately`).
export type LatelyCard = LatelyRecord | LatelyPodium | LatelyFriends;

export type WaitingRound = {
  cubemeetId: string;
  cubemeetName: string;
  // The finished round, whose list decides who goes on.
  roundId: string;
  event: string;
  eventName: string;
  next: string;
  finished: number;
};

export type HomeData = {
  // Null when nothing is planned.
  stage: HomeMeet | null;
  // Live ones besides the stage.
  live: HomeMeet[];
  waiting: WaitingRound[];
  lately: LatelyCard[];
  coming: ListedCubemeet[];
  // Who was in the Cubemeet on the stage that just ended.
  met: MetPerson[];
  // Only read when nothing is planned: they fill your cube then. Null without an account.
  cubedWith: CubePerson[] | null;
  me: CubeMe;
};

const COMING_ROWS = 5;
// The four sides of the cube without your own place.
const ON_CUBE = 35;
// Without an account the round of each live one is a read of its own.
const VISITOR_LIVE = 4;

const roundWord = (round: number, rounds: number) =>
  round === rounds ? "Final" : "Round " + round;

type RoundJson = { event: string; round: number; rounds: number };
type MyRoundJson = RoundJson & { round_id: string; solves: number; required: number };
type FaceJson = { id: string; name: string; avatar_path: string | null };

const toPerson = ({ id, name, avatar_path }: FaceJson): CubePerson => ({
  id,
  name,
  path: avatar_path,
});

async function fetchMeets(): Promise<HomeMeet[] | null> {
  const { data, error } = await supabase.rpc("list_home_cubemeets", { p_faces: ON_CUBE });
  if (error || !data) return null;
  return data.flatMap((row) => {
    const status = toListedStatus(row.status);
    const place = PLACES[row.place - 1];
    if (status === null || place === undefined) return [];
    const nameOf = (code: string) => row.event_names[row.event_codes.indexOf(code)] ?? code;
    const mine = row.my_round as MyRoundJson | null;
    const came = row.my_place as { event: string; place: number } | null;
    return [
      {
        id: row.id,
        name: row.name,
        status,
        kind: toKind(row.kind),
        isPrivate: row.is_private,
        dateLabel: null,
        dates: datesOf(row),
        location: locationOf(row),
        eventCodes: row.event_codes,
        eventNames: row.event_names,
        goingCount: row.going_count,
        // The generated types leave out what can be null.
        capacity: row.capacity as number | null,
        isIn: row.is_registered,
        organizes: row.is_organizer,
        canJoin: row.joining === "open" && !row.is_registered,
        place,
        finishedAt: row.finished_at as string | null,
        deadline: row.registration_deadline as string | null,
        liveRounds: (row.live_rounds as RoundJson[]).map(({ event, round, rounds }) => ({
          event,
          eventName: nameOf(event),
          round: roundWord(round, rounds),
          first: round === 1,
        })),
        myRound: mine && {
          id: mine.round_id,
          event: mine.event,
          eventName: nameOf(mine.event),
          round: roundWord(mine.round, mine.rounds),
          solves: mine.solves,
          required: mine.required,
        },
        came: came && { eventName: nameOf(came.event), place: came.place },
        people: (row.faces as FaceJson[]).map(toPerson),
      },
    ];
  });
}

async function fetchWaiting(): Promise<WaitingRound[] | null> {
  const { data, error } = await supabase.rpc("list_home_waiting");
  if (error || !data) return null;
  return data.map((row) => ({
    cubemeetId: row.cubemeet_id,
    cubemeetName: row.cubemeet_name,
    roundId: row.round_id,
    event: row.event_code,
    eventName: row.event_name,
    next: roundWord(row.next_round, row.rounds),
    finished: row.finished_count,
  }));
}

async function fetchCubedWith(): Promise<CubePerson[]> {
  const { data } = await supabase.rpc("list_cubed_with", { p_limit: ON_CUBE });
  return (data ?? []).map((row) => ({
    id: row.profile_id,
    name: row.display_name,
    path: row.avatar_path as string | null,
  }));
}

async function fetchLately(): Promise<LatelyCard[] | null> {
  const { data, error } = await supabase.rpc("list_home_lately");
  if (error || !data) return null;
  return data.flatMap((row): LatelyCard[] => {
    const faces = row.people as (FaceJson & { place: number | null })[];
    const base = { meetId: row.cubemeet_id, meetName: row.cubemeet_name, at: row.happened_at };
    const event = { event: row.event_code, eventName: row.event_name };
    if (faces.length === 0) return [];
    switch (row.kind) {
      case "record":
        return [
          {
            ...base,
            ...event,
            kind: "record",
            key: ["record", row.cubemeet_id, row.event_code, faces[0].id].join(),
            type: row.record_type === "single" ? "single" : "average",
            cs: row.value_cs,
            community: row.community_name,
            person: toPerson(faces[0]),
          },
        ];
      case "podium":
        return [
          {
            ...base,
            ...event,
            kind: "podium",
            key: "podium," + row.cubemeet_id,
            people: faces.map((face) => ({ ...toPerson(face), place: face.place ?? 3 })),
          },
        ];
      case "friends":
        return [
          {
            ...base,
            kind: "friends",
            key: "friends," + row.cubemeet_id,
            people: faces.map(toPerson),
            count: row.people_count,
            dates: datesOf(row),
            location: locationOf(row),
            isIn: false,
          },
        ];
      default:
        return [];
    }
  });
}

// Which of these Cubemeets the person is in by now.
export async function fetchJoined(userId: string, meetIds: string[]): Promise<string[]> {
  if (meetIds.length === 0) return [];
  const { data } = await supabase
    .from("cubemeet_participants")
    .select("cubemeet_id")
    .eq("profile_id", userId)
    .in("cubemeet_id", meetIds);
  return (data ?? []).map((row) => row.cubemeet_id);
}

// The people of a Cubemeet that ended, with how you stand with each. Who is no friend yet comes first.
async function fetchMet(userId: string, people: CubePerson[]): Promise<MetPerson[]> {
  if (people.length === 0) return [];
  const { data, error } = await supabase
    .from("friendships")
    .select("requester_id, addressee_id, status")
    .or("requester_id.eq." + userId + ",addressee_id.eq." + userId);
  // Without the answer every one of them would seem a stranger.
  if (error) return [];
  const ties = new Map<string, Tie>(
    data.map((row) => {
      const mine = row.requester_id === userId;
      const tie = row.status === "accepted" ? "friend" : mine ? "asked" : "asks";
      return [mine ? row.addressee_id : row.requester_id, tie];
    }),
  );
  const met = people.map((person) => ({ ...person, tie: ties.get(person.id) ?? "none" }));
  return [
    ...met.filter(({ tie }) => tie !== "friend"),
    ...met.filter(({ tie }) => tie === "friend"),
  ];
}

function forVisitor(item: ListedCubemeet, place: Place, liveRounds: LiveRound[]): HomeMeet {
  return {
    ...item,
    place,
    finishedAt: null,
    deadline: null,
    liveRounds,
    myRound: null,
    came: null,
    people: null,
  };
}

async function fetchVisitorHome(): Promise<HomeData | null> {
  const query = { mine: false, communityId: null, search: "", visitor: true };
  const [ongoing, upcoming] = await Promise.all([
    fetchCubemeetsPage({ ...query, status: "ongoing" }, 0, 20),
    fetchCubemeetsPage({ ...query, status: "upcoming" }, 0),
  ]);
  if (!ongoing.ok || !upcoming.ok) return null;
  const live = [
    ...ongoing.items.filter((item) => item.canJoin),
    ...ongoing.items.filter((item) => !item.canJoin),
  ].slice(0, VISITOR_LIVE);
  const meets = await Promise.all(
    live.map(async (item) => {
      const page = await fetchPublicCubemeet(item.id);
      const rounds = page.kind === "ready" ? page.cubemeet.live : [];
      return forVisitor(
        item,
        item.canJoin ? "joinable" : "closed",
        rounds.map(({ code, name, round, first }) => ({
          event: code,
          eventName: name,
          round,
          first,
        })),
      );
    }),
  );
  const next = upcoming.items.find((item) => item.canJoin);
  const stage = meets[0] ?? (next ? forVisitor(next, "open", []) : null);
  return {
    stage,
    live: meets.slice(1),
    waiting: [],
    lately: [],
    met: [],
    coming: upcoming.items.filter((item) => item.id !== stage?.id).slice(0, COMING_ROWS),
    cubedWith: null,
    me: NOBODY,
  };
}

// Null when it could not be read.
export async function fetchHome(userId: string | null): Promise<HomeData | null> {
  try {
    if (userId === null) return await fetchVisitorHome();
    const [meets, waiting, lately, upcoming, me] = await Promise.all([
      fetchMeets(),
      fetchWaiting(),
      fetchLately(),
      fetchCubemeetsPage(
        { status: "upcoming", mine: false, communityId: null, search: "" },
        0,
        COMING_ROWS + 1,
      ),
      fetchOwnProfile(userId),
    ]);
    if (meets === null || waiting === null || lately === null || !upcoming.ok) return null;
    const stage = meets[0] ?? null;
    return {
      stage,
      live: meets.slice(1).filter((meet) => meet.status === "ongoing"),
      waiting,
      // The one on the stage already says who is in it.
      lately: lately.filter((card) => card.kind !== "friends" || card.meetId !== stage?.id),
      met: stage?.place === "ended" ? await fetchMet(userId, stage.people ?? []) : [],
      coming: upcoming.items.filter((item) => item.id !== stage?.id).slice(0, COMING_ROWS),
      cubedWith: stage === null ? await fetchCubedWith() : [],
      me: me ? { name: me.displayName, path: me.avatarPath } : NOBODY,
    };
  } catch {
    return null;
  }
}
