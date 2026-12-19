import type { OrganizerPerson } from "./organizers-api";

// SHELL (screen 16, Transfer ownership, session 63): sample people, preview switches and a fake
// offer store. There is NO database behind it. Delete this file at the database step (the real
// picker reads people like the Add an organizer sheet, and the offer comes from a table).

export type ShellPerson = OrganizerPerson & { isOrganizer: boolean };

export type PickerShellState = "ready" | "loading" | "error";

// Preview switches for the frames. Keep the defaults.
export const PICKER_SHELL_STATE: PickerShellState = "ready";
export const SEND_SHELL_RESULT: "ok" | "fail" = "ok";
export const WITHDRAW_SHELL_RESULT: "ok" | "fail" = "ok";
// How long the fake send and withdraw take.
export const SHELL_DELAY_MS = 900;

export const SHELL_FRIENDS: ShellPerson[] = [
  { id: "shell-1", name: "Marco Kim", username: "marcokim", avatarPath: null, isOrganizer: true },
  {
    id: "shell-2",
    name: "Sophia Lee",
    username: "sophialee",
    avatarPath: null,
    isOrganizer: false,
  },
];

export const SHELL_EVERYONE: ShellPerson[] = [
  {
    id: "shell-3",
    name: "Tina Lopez",
    username: "tinalopez",
    avatarPath: null,
    isOrganizer: false,
  },
  { id: "shell-4", name: "Jane Doe", username: "janedoe", avatarPath: null, isOrganizer: false },
  {
    id: "shell-5",
    name: "Alexandra Katherine Montserrat Villanueva Santos",
    username: "alexandravs",
    avatarPath: null,
    isOrganizer: false,
  },
];

export type ShellOffer = { cubemeetId: string; to: ShellPerson; sentAt: string };

let current: ShellOffer | null = null;

// The pending offer of this Cubemeet, or null.
export function getShellOffer(cubemeetId: string): ShellOffer | null {
  return current !== null && current.cubemeetId === cubemeetId ? current : null;
}

export function setShellOffer(offer: ShellOffer) {
  current = offer;
}

export function clearShellOffer() {
  current = null;
}
