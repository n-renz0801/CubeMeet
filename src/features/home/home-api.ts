import { fetchOwnProfile } from "@/features/auth/profile-api";
import { fetchPublicCubemeet } from "@/features/cubemeets/public-cubemeet-api";
import {
  datesOf,
  fetchCubemeetsPage,
  locationOf,
  toListedStatus,
  type ListedCubemeet,
} from "@/features/cubemeets/list-cubemeets-api";
import { supabase } from "@/lib/supabase";

import type { CubePerson } from "./people-cube";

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
  coming: ListedCubemeet[];
  // Only read when nothing is planned: they fill your cube then. Null without an account.
  cubedWith: CubePerson[] | null;
  myName: string;
};

const COMING_ROWS = 5;
// Without an account the round of each live one is a read of its own.
const VISITOR_LIVE = 4;

const roundWord = (round: number, rounds: number) =>
  round === rounds ? "Final" : "Round " + round;

type RoundJson = { event: string; round: number; rounds: number };
type MyRoundJson = RoundJson & { round_id: string; solves: number; required: number };
type FaceJson = { id: string; name: string; avatar_path: string | null };

async function fetchMeets(): Promise<HomeMeet[] | null> {
  const { data, error } = await supabase.rpc("list_home_cubemeets");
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
        people: (row.faces as FaceJson[]).map(({ id, name, avatar_path }) => ({
          id,
          name,
          path: avatar_path,
        })),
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
  const { data } = await supabase.rpc("list_cubed_with");
  return (data ?? []).map((row) => ({
    id: row.profile_id,
    name: row.display_name,
    path: row.avatar_path as string | null,
  }));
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
    coming: upcoming.items.filter((item) => item.id !== stage?.id).slice(0, COMING_ROWS),
    cubedWith: null,
    myName: "",
  };
}

// Null when it could not be read.
export async function fetchHome(userId: string | null): Promise<HomeData | null> {
  try {
    if (userId === null) return await fetchVisitorHome();
    const [meets, waiting, upcoming, me] = await Promise.all([
      fetchMeets(),
      fetchWaiting(),
      fetchCubemeetsPage(
        { status: "upcoming", mine: false, communityId: null, search: "" },
        0,
        COMING_ROWS + 1,
      ),
      fetchOwnProfile(userId),
    ]);
    if (meets === null || waiting === null || !upcoming.ok) return null;
    const stage = meets[0] ?? null;
    return {
      stage,
      live: meets.slice(1).filter((meet) => meet.status === "ongoing"),
      waiting,
      coming: upcoming.items.filter((item) => item.id !== stage?.id).slice(0, COMING_ROWS),
      cubedWith: stage === null ? await fetchCubedWith() : [],
      myName: me?.displayName ?? "",
    };
  } catch {
    return null;
  }
}
