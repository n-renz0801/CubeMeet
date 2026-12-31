import { initials } from "@/components/ui/avatar";

import type { CubemeetEvent } from "../events-api";
import { eventSign } from "../event-icon";
import { formatLocation } from "../location-sheet";
import { resultText, type RecordMarks, type ResultRow } from "../round-results-api";
import { formatName, type Round } from "../rounds-api";
import { cubemeetName, type CubemeetPage } from "../use-cubemeet-page";
import { fullLastDay } from "../when-text";

import type { PictureContent, PicturePerson } from "./designs";

// No picture has more people than this.
const MOST = 8;

export type SharedPerson = PicturePerson & { avatarPath: string | null };
export type SharedResults = Omit<PictureContent, "people"> & { people: SharedPerson[] };

// The mark of the result that decides the place: the average, or in a best-of format the best solve.
function markOf(row: ResultRow, averaged: boolean, marks?: RecordMarks): PicturePerson["mark"] {
  const best = row.attempts.find((item) => item.counted && item.cs === row.singleCs);
  const mark = marks?.get(averaged ? "average" : (best?.attempt ?? "average"));
  return mark === undefined ? null : mark === "community" ? "Record" : "PR";
}

// What the pictures of a finished event say. Solves, DNFs and scrambles stay out, and so does the place
// of a private Cubemeet: a picture travels further than the page.
export function resultsToShare(
  cubemeet: CubemeetPage["cubemeet"],
  event: CubemeetEvent,
  round: Round,
  rows: ResultRow[],
  averaged: boolean,
  records: Map<string, RecordMarks>,
): SharedResults {
  const { location } = cubemeet;
  const known =
    location.type === "physical" && (location.venue.trim() || location.address.trim()) !== "";
  const place = known && !cubemeet.isPrivate ? formatLocation(location) : null;
  return {
    cubemeet: cubemeetName(cubemeet).normalize("NFC"),
    event: event.name,
    icon: eventSign(event.code),
    format: formatName(round.format),
    line: [fullLastDay(cubemeet.dates), place].filter(Boolean).join(", ").normalize("NFC"),
    people: rows
      .filter((row) => row.rank !== null && (averaged ? row.averageCs : row.singleCs) !== null)
      .slice(0, MOST)
      .map((row) => ({
        name: row.name.trim().replace(/\s+/g, " ").normalize("NFC"),
        initials: initials(row.name),
        avatarPath: row.avatarPath,
        photo: null,
        time: resultText(row, averaged),
        place: row.rank ?? 0,
        mark: markOf(row, averaged, records.get(row.profileId)),
      })),
  };
}
