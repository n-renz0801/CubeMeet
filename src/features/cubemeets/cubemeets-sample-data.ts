// SAMPLE DATA for the Cubemeets tab shell (session 42, 9 Dec 2026). There is no Cubemeets table
// yet: slice 1 of Phase 5 adds it. When it exists, delete this file and load the list from the
// database. To see the other states of the tab, change SHELL_STATE below.

export type CubemeetStatus = "draft" | "ongoing" | "upcoming" | "concluded";
export type CubemeetRole = "creator" | "organizer" | "participant";

// Shell only: which state of the tab to draw. "ready" shows the sample list, "empty" shows no
// Cubemeets and no drafts, "loading" and "error" show those states.
export type ShellState = "ready" | "empty" | "loading" | "error";
export const SHELL_STATE: ShellState = "error" as ShellState;

export type CubemeetListItem = {
  id: string;
  // A draft may have no name yet (an empty string).
  name: string;
  status: CubemeetStatus;
  // Ready-made text for the shell. The real screen formats the dates and shows the original time
  // zone (still an open design question, screens 04 and 10).
  dateLabel: string | null;
  placeLabel: string | null;
  role: CubemeetRole;
  // Drafts only, for example "2m ago".
  savedLabel: string | null;
};

export const SAMPLE_CUBEMEETS: CubemeetListItem[] = [
  {
    id: "sample-draft-1",
    name: "Spring Championship",
    status: "draft",
    dateLabel: null,
    placeLabel: null,
    role: "creator",
    savedLabel: "2m ago",
  },
  {
    id: "sample-ongoing-1",
    name: "Spring Speedcube Championship",
    status: "ongoing",
    dateLabel: "Apr 12\u201313",
    placeLabel: "Metro Convention Center",
    role: "organizer",
    savedLabel: null,
  },
  {
    id: "sample-upcoming-1",
    name: "Riverside Cubing Meetup",
    status: "upcoming",
    dateLabel: "Apr 26, 10:00 AM",
    placeLabel: "Riverside Community Center",
    role: "creator",
    savedLabel: null,
  },
  {
    id: "sample-concluded-1",
    name: "Winter Cube Open",
    status: "concluded",
    dateLabel: "Jan 18\u201319",
    placeLabel: "Central Expo Hall",
    role: "participant",
    savedLabel: null,
  },
];
