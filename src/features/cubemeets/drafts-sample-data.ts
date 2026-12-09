// SAMPLE DATA for the Your drafts screen shell (session 50, 9 Dec 2026). There is no drafts table
// yet: slice 1 of Phase 5 adds it. When it exists, delete this file and load the drafts from the
// database, newest saved first. To see the other states of the screen, change DRAFTS_SHELL_STATE.

// "ready" shows the sample list, "empty" shows no drafts, "loading" and "error" show those states.
export type DraftsShellState = "ready" | "empty" | "loading" | "error";
export const DRAFTS_SHELL_STATE: DraftsShellState = "ready" as DraftsShellState;

export type DraftListItem = {
  id: string;
  // A draft may have no name yet (an empty string).
  name: string;
  // Ready-made text for the shell, for example "2m ago".
  savedLabel: string;
};

export const SAMPLE_DRAFTS: DraftListItem[] = [
  { id: "sample-draft-1", name: "Spring Speedcube Championship", savedLabel: "2m ago" },
  { id: "sample-draft-2", name: "", savedLabel: "yesterday" },
  { id: "sample-draft-3", name: "Riverside Cubing Meetup", savedLabel: "3 days ago" },
  {
    id: "sample-draft-4",
    name: "Metro Manila Inter-School Rubik\u2019s Cube Open and Friendly Meetup 2027",
    savedLabel: "1 week ago",
  },
  { id: "sample-draft-5", name: "Weekend 3x3 Practice", savedLabel: "2 weeks ago" },
];
