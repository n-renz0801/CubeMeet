import { shortPlace } from "@/features/cubemeets/meet-row";
import { ordinal } from "@/features/cubemeets/live/names";
import { dayOf, dayText } from "@/features/cubemeets/when-text";

import type { HomeMeet, LatelyFriends } from "./home-api";

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(date: Date): number {
  return Math.round(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() / DAY_MS,
  );
}

// "Today", "Tomorrow", "In 14 days", or null without a date.
export function untilText({ dates }: HomeMeet): string | null {
  const start = dates.startDate;
  if (!start) return null;
  const days = dayNumber(new Date(start.y, start.m - 1, start.d)) - dayNumber(new Date());
  // A Cubemeet of more days that has begun and was not started yet.
  if (days <= 0) return "Today";
  return days === 1 ? "Tomorrow" : "In " + days + " days";
}

export function endedText({ finishedAt }: HomeMeet): string {
  if (finishedAt === null) return "Ended";
  const days = dayNumber(new Date()) - dayNumber(new Date(finishedAt));
  return days <= 0 ? "Ended today" : days === 1 ? "Ended yesterday" : "Ended " + days + " days ago";
}

// "today", "yesterday", "12 Dec": when a Cubemeet of the last weeks ended.
export function agoText(iso: string): string {
  const days = dayNumber(new Date()) - dayNumber(new Date(iso));
  if (days <= 0) return "today";
  // Without the weekday.
  return days === 1 ? "yesterday" : dayOf(iso).split(" ").slice(1).join(" ");
}

// "Ana is going", "Ana and Nico are going", "Ana, Nico and 3 more are going".
export function goingText({ people, count }: LatelyFriends): string {
  const names = people.map(({ name }) => name.trim().split(/\s+/)[0]);
  if (count === 1) return names[0] + " is going";
  if (count === 2) return names.join(" and ") + " are going";
  if (count === 3) return names[0] + ", " + names[1] + " and " + names[2] + " are going";
  return names[0] + ", " + names[1] + " and " + (count - 2) + " more are going";
}

// "Sun 17 Jan, Cebu City".
export function whereText({ dates, location }: LatelyFriends): string | null {
  const day = dates.startDate && dayText(dates.startDate);
  return [day, shortPlace(location)].filter(Boolean).join(", ") || null;
}

export function placesLeft({ capacity, goingCount }: HomeMeet): string | null {
  if (capacity === null || goingCount === null) return null;
  const left = Math.max(0, capacity - goingCount);
  return left === 1 ? "1 place left" : left + " places left";
}

// "Round 1 is open", "3x3 Round 2", or null between the rounds.
export function roundText({ liveRounds }: HomeMeet): string | null {
  if (liveRounds.some((round) => round.first)) return "Round 1 is open";
  const [round] = liveRounds;
  return round ? round.eventName + " " + round.round : null;
}

// The most useful thing to know before you join.
export function joinText(meet: HomeMeet): string | null {
  const live = meet.status === "ongoing" ? roundText(meet) : null;
  if (live !== null) return live;
  const left = placesLeft(meet);
  if (left !== null) return left;
  if (meet.deadline !== null) return "Open until " + dayOf(meet.deadline);
  if (meet.goingCount === null) {
    // Without an account: nothing about people.
    const { eventNames } = meet;
    if (eventNames.length === 0) return null;
    return eventNames.length <= 3 ? eventNames.join(", ") : eventNames.length + " events";
  }
  return meet.goingCount === 0 ? "Nobody yet" : meet.goingCount + " going";
}

export function cameText({ came }: HomeMeet): string | null {
  return came && "You came " + ordinal(came.place) + " in " + came.eventName;
}

// The line of a row under Also live: "Online, 2 of 5 solves in".
export function liveRowText(meet: HomeMeet): string {
  const { myRound, place } = meet;
  let state = roundText(meet);
  if (myRound && (place === "waits" || place === "in")) {
    const { solves, required } = myRound;
    if (solves < required) {
      if (place === "waits") state = solves + " of " + required + " solves in";
    } else {
      state = required === 1 ? "your solve is in" : "all " + required + " solves in";
    }
  }
  const parts = [shortPlace(meet.location), state].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(", ") : "Live now";
}
