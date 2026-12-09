import { formatCommunity } from "./community-sheet";
import { getCreatedCubemeet } from "./created-cubemeet-store";
import type { DatesValue } from "./dates-model";
import { locationDetail } from "./location-detail";
import { formatLocation } from "./location-sheet";

// SAMPLE DATA for the Cubemeet page shell (screen 10, session 54, 10 Dec 2026). There is no
// Cubemeets table yet: the database step for slice 1 adds it and the read side of this page.
// Delete this file at that build and load the Cubemeet by its id instead.
//
// Preview switches (shell only, keep both at their defaults):
// - PAGE_SHELL_STATE: "ready" is the normal page, "loading" the skeleton frame, "error" the
//   failed frame.
// - PAGE_PREVIEW_ID: null opens the Cubemeet that was just created (id "created"). Set it to
//   "upcoming", "ongoing" or "concluded" to see the three sample frames of the picture.

export type PageStatus = "upcoming" | "ongoing" | "concluded";
export type PageShellState = "ready" | "loading" | "error";
export const PAGE_SHELL_STATE = "ready" as PageShellState;
export const PAGE_PREVIEW_ID = null as string | null;

export type PageLocationKind = "physical" | "online" | "none";

export type CubemeetPageData = {
  name: string;
  description: string;
  status: PageStatus;
  dates: DatesValue;
  // Ready-made text for the shell. "Not specified" with kind "none" when there is no location.
  locationText: string;
  locationDetail: string | null;
  locationKind: PageLocationKind;
  // The meeting link that a tap copies (online only), otherwise null.
  copyValue: string | null;
  // The community name, or null when the Cubemeet is independent.
  communityName: string | null;
  creatorName: string;
};

const SAMPLE_CREATOR = "Juan Dela Cruz";
const MANILA = "Asia/Manila";

export const SAMPLE_PAGES: Record<string, CubemeetPageData> = {
  // Frame 1 of the picture: everything filled in.
  upcoming: {
    name: "Spring Speedcube Championship",
    description: "A major speedcubing event for all skill levels.",
    status: "upcoming",
    dates: {
      startDate: { y: 2027, m: 4, d: 12 },
      startTime: { h: 9, min: 0 },
      endDate: { y: 2027, m: 4, d: 13 },
      endTime: { h: 18, min: 0 },
      endEdited: true,
      tzId: MANILA,
    },
    locationText: "SM Mall of Asia, Pasay City, Metro Manila",
    locationDetail: null,
    locationKind: "physical",
    copyValue: null,
    communityName: "Philippine Cubers",
    creatorName: SAMPLE_CREATOR,
  },
  // Frame 2: online, independent, no description.
  ongoing: {
    name: "Metro Manila Online Speedcube Meetup",
    description: "",
    status: "ongoing",
    dates: {
      startDate: { y: 2027, m: 5, d: 16 },
      startTime: { h: 14, min: 0 },
      endDate: { y: 2027, m: 5, d: 16 },
      endTime: { h: 17, min: 0 },
      endEdited: true,
      tzId: MANILA,
    },
    locationText: "https://meet.cubemeet.app/mm-online",
    locationDetail: null,
    locationKind: "online",
    copyValue: "https://meet.cubemeet.app/mm-online",
    communityName: null,
    creatorName: SAMPLE_CREATOR,
  },
  // Frame 3: a very long name, no location, no dates (the written brief wins over the picture,
  // which drew dates here).
  concluded: {
    name: "Metro Manila Inter-School Rubik\u2019s Cube Championship 2027 Qualifier",
    description: "A premier event for schools across Metro Manila.",
    status: "concluded",
    dates: {
      startDate: null,
      startTime: null,
      endDate: null,
      endTime: null,
      endEdited: false,
      tzId: MANILA,
    },
    locationText: "Not specified",
    locationDetail: null,
    locationKind: "none",
    copyValue: null,
    communityName: null,
    creatorName: SAMPLE_CREATOR,
  },
};

// The Cubemeet that was just created on Review (shell store), shown as an Upcoming page.
function fromCreated(): CubemeetPageData | null {
  const created = getCreatedCubemeet();
  if (!created) return null;
  const text = formatLocation(created.location);
  const kind: PageLocationKind =
    text === "Not specified" ? "none" : created.location.type === "online" ? "online" : "physical";
  return {
    name: created.name.trim(),
    description: created.description.trim(),
    status: "upcoming",
    dates: created.dates,
    locationText: text,
    locationDetail: locationDetail(created.location) ?? null,
    locationKind: kind,
    copyValue: kind === "online" && text.startsWith("http") ? text : null,
    communityName: created.community === null ? null : formatCommunity(created.community).value,
    creatorName: SAMPLE_CREATOR,
  };
}

// null means "not found": the page then shows the error frame.
export function loadPageData(id: string): CubemeetPageData | null {
  if (id === "created") return fromCreated();
  return SAMPLE_PAGES[id] ?? null;
}
