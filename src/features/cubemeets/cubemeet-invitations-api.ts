import { supabase } from "@/lib/supabase";
import type { RowPerson } from "@/types/person";

import { fetchEventNames } from "./event-names";
import { fetchEveryone, type Participant } from "./participants-api";
import { fetchRegistration } from "./registration-api";

// Invitations to a whole Cubemeet (`eventCode` null) or to one event of it. The database decides who may
// send, take back and answer them. A yes works also when registration is closed, never when it is full.

// `stale: true` means the page was out of date, so the caller should read everything again.
export type InvitationResult = { ok: true } | { ok: false; message: string; stale: boolean };

const INVITE_FAILED = "Couldn\u2019t send the invitation. Check your connection and try again.";
const WITHDRAW_FAILED =
  "Couldn\u2019t withdraw the invitation. Check your connection and try again.";
const RESPOND_FAILED = "Couldn\u2019t send your answer. Check your connection and try again.";

const MESSAGES: [string, string][] = [
  ["no_pending_invitation", "This invitation is no longer open."],
  ["registration_full", "All places are taken."],
  ["event_ended", "This event has ended."],
  ["invalid_events", "This event was removed."],
  ["invalid_status", "This Cubemeet is finished."],
  ["cubemeet_not_found", "You can\u2019t change this Cubemeet."],
  ["user_not_found", "This person has no account any more."],
  ["too_many_pending", "100 invitations are open. Withdraw some before inviting more people."],
];

// The person is already where the caller wanted them: a second tap, or someone else was faster.
const INVITE_DONE = ["already_invited", "already_registered"];
const WITHDRAW_DONE = ["no_pending_invitation"];

async function run(
  call: PromiseLike<{ error: { message?: string | null } | null }>,
  fallback: string,
  done: string[] = [],
): Promise<InvitationResult> {
  try {
    const { error } = await call;
    const text = error?.message ?? "";
    if (!error || done.some((code) => text.includes(code))) return { ok: true };
    if (text.includes("not_signed_in")) {
      return {
        ok: false,
        message: "Your session ended. Log in again and try once more.",
        stale: false,
      };
    }
    const found = MESSAGES.find(([code]) => text.includes(code));
    return { ok: false, message: found?.[1] ?? fallback, stale: found !== undefined };
  } catch {
    return { ok: false, message: fallback, stale: false };
  }
}

export function inviteToCubemeet(
  cubemeetId: string,
  userId: string,
  eventCode: string | null,
): Promise<InvitationResult> {
  return run(
    supabase.rpc("invite_to_cubemeet", {
      p_cubemeet_id: cubemeetId,
      p_user_id: userId,
      p_event_code: eventCode ?? undefined,
    }),
    INVITE_FAILED,
    INVITE_DONE,
  );
}

export function withdrawCubemeetInvitation(
  cubemeetId: string,
  userId: string,
  eventCode: string | null,
): Promise<InvitationResult> {
  return run(
    supabase.rpc("withdraw_cubemeet_invitation", {
      p_cubemeet_id: cubemeetId,
      p_user_id: userId,
      p_event_code: eventCode ?? undefined,
    }),
    WITHDRAW_FAILED,
    WITHDRAW_DONE,
  );
}

// A yes to an event: in the Cubemeet, the event and its Round 1 at once. A yes to the Cubemeet is
// `registerForCubemeet` with the events the person picked, which closes the invitation.
export function respondToCubemeetInvitation(
  cubemeetId: string,
  accept: boolean,
  eventCode: string | null,
): Promise<InvitationResult> {
  return run(
    supabase.rpc("respond_to_cubemeet_invitation", {
      p_cubemeet_id: cubemeetId,
      p_accept: accept,
      p_event_code: eventCode ?? undefined,
    }),
    RESPOND_FAILED,
  );
}

export type MyInvitation = { eventCode: string | null; inviterName: string };

// The open invitation of this person, the one to the whole Cubemeet before one to an event. Null also
// when it could not be read: the page works without it.
export async function fetchMyInvitation(
  cubemeetId: string,
  myId: string,
): Promise<MyInvitation | null> {
  try {
    const { data, error } = await supabase
      .from("cubemeet_invitations")
      .select("event_code, inviter:profiles!cubemeet_invitations_inviter_id_fkey(display_name)")
      .eq("cubemeet_id", cubemeetId)
      .eq("invitee_id", myId)
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    if (error) return null;
    const row = data.find((item) => item.event_code === null) ?? data[0];
    if (!row) return null;
    return { eventCode: row.event_code, inviterName: row.inviter?.display_name ?? "Someone" };
  } catch {
    return null;
  }
}

export type OpenInvitation = RowPerson & { eventCode: string | null; eventName: string | null };

// Everyone with an open invitation, oldest first, for organizers. Someone invited to two events is in it
// twice. Null when it could not be read.
export async function fetchOpenInvitations(cubemeetId: string): Promise<OpenInvitation[] | null> {
  try {
    const [{ data, error }, names] = await Promise.all([
      supabase
        .from("cubemeet_invitations")
        .select(
          "event_code, invitee:profiles!cubemeet_invitations_invitee_id_fkey(id, display_name, username, avatar_path)",
        )
        .eq("cubemeet_id", cubemeetId)
        .eq("status", "pending")
        .order("created_at", { ascending: true }),
      fetchEventNames(),
    ]);
    if (error) return null;
    return data.flatMap(({ event_code: code, invitee }) =>
      invitee
        ? [
            {
              id: invitee.id,
              name: invitee.display_name,
              username: invitee.username ?? "",
              avatarPath: invitee.avatar_path,
              eventCode: code,
              eventName: code && (names?.find((event) => event.code === code)?.name ?? code),
            },
          ]
        : [],
    );
  } catch {
    return null;
  }
}

export type InvitePeople = {
  going: Participant[];
  invited: OpenInvitation[];
  // The limit, when every place is taken.
  fullAt: number | null;
};

// How everyone stands, for inviting. Null when a part could not be read.
export async function fetchInvitePeople(cubemeetId: string): Promise<InvitePeople | null> {
  const [going, invited, registration] = await Promise.all([
    fetchEveryone(cubemeetId),
    fetchOpenInvitations(cubemeetId),
    fetchRegistration(cubemeetId),
  ]);
  if (going === null || invited === null || !registration.ok) return null;
  const { capacity, participantCount } = registration.registration;
  return {
    going,
    invited,
    fullAt: capacity !== null && participantCount >= capacity ? capacity : null,
  };
}
