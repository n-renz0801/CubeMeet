import { supabase } from "@/lib/supabase";

// What a notification asks of the person, and how it stands now. `pending` waits for an answer; with
// any other status the row says how it went.
export type ActionKind = "invitation" | "transfer" | "friend" | "ownership" | "cubemeet";
export type ActionStatus = "pending" | "accepted" | "declined" | "withdrawn" | "closed";
export type NotificationAction = { kind: ActionKind; status: ActionStatus };

// One notification as the Notifications screen needs it. `actor` is the person who caused it
// (sent or accepted the friend request, sent the invitation or the ownership offer). It is null
// when that person's account is deleted, because the profiles policy hides deleted accounts.
// `communityId` and `communityName` are set for the community types; a deleted community takes
// its notifications with it (the column cascades), so a row never points at a missing page.
// `action` is null for a row that asks nothing (or whose state could not be read).
export type NotificationItem = {
  id: string;
  type: string;
  createdAt: string;
  readAt: string | null;
  actor: { id: string; displayName: string; avatarPath: string | null } | null;
  communityId: string | null;
  communityName: string | null;
  cubemeetId: string | null;
  cubemeetName: string | null;
  // Set only for the event types.
  eventName: string | null;
  eventCode: string | null;
  // Set only for advanced_to_round.
  roundNumber: number | null;
  action: NotificationAction | null;
};

type ActorRow = { id: string; display_name: string; avatar_path: string | null };
type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  created_at: string;
  read_at: string | null;
  community_id: string | null;
  cubemeet_id: string | null;
  round_number: number | null;
  actor: ActorRow | null;
  community: { name: string } | null;
  cubemeet: { name: string } | null;
  event: { code: string; name: string } | null;
};

// How many of the newest notifications the screen loads. There is no paging yet.
const LIST_LIMIT = 100;

// The types whose row opens a community page (slice 3e).
const COMMUNITY_TYPES = ["community_invitation_received", "community_transfer_received"];

function isCommunityNotification(type: string): boolean {
  return COMMUNITY_TYPES.includes(type);
}

// The community page a tap on this notification opens, or null when it opens something else.
export function communityIdToOpen(item: NotificationItem): string | null {
  return isCommunityNotification(item.type) ? item.communityId : null;
}

// The types whose row opens a Cubemeet page (screen 15).
const CUBEMEET_TYPES = [
  "organizer_appointed",
  "ownership_offer_received",
  "ownership_offer_accepted",
  "ownership_offer_declined",
  "registration_confirmed",
  "participant_withdrew",
  "registration_deadline_changed",
  "removed_from_cubemeet",
  "event_withdrew",
  "event_removed",
  "removed_from_event",
  "event_ended",
  "event_reopened",
  "advanced_to_round",
  "cubemeet_started",
  "cubemeet_created",
  "cubemeet_invitation_received",
];

function isCubemeetNotification(type: string): boolean {
  return CUBEMEET_TYPES.includes(type);
}

// The Cubemeet page a tap on this notification opens, or null when it opens something else.
export function cubemeetIdToOpen(item: NotificationItem): string | null {
  return isCubemeetNotification(item.type) ? item.cubemeetId : null;
}

// The event it opens on that page: its rankings, or the one the person said yes to.
export function eventCodeToOpen(item: NotificationItem): string | null {
  const joined = item.type === "cubemeet_invitation_received" && item.action?.status === "accepted";
  return item.type === "event_ended" || joined ? item.eventCode : null;
}

// A notification and the invitation, offer or request it belongs to are written in one database
// transaction, so their times are equal. This window only guards against a different, newer
// request between the same two people (for example after a decline and a new request).
const MATCH_WINDOW_MS = 60000;

function toStatus(value: string): ActionStatus | null {
  if (value === "cancelled") return "closed";
  if (
    value === "pending" ||
    value === "accepted" ||
    value === "declined" ||
    value === "withdrawn"
  ) {
    return value;
  }
  return null;
}

function closestRow<T extends { created_at: string }>(rows: T[], at: string): T | null {
  const target = Date.parse(at);
  let best: T | null = null;
  let bestGap = Infinity;
  for (const row of rows) {
    const gap = Math.abs(Date.parse(row.created_at) - target);
    if (gap < bestGap) {
      best = row;
      bestGap = gap;
    }
  }
  return best !== null && bestGap <= MATCH_WINDOW_MS ? best : null;
}

async function invitationActions(
  me: string,
  rows: NotificationRow[],
  out: Map<string, NotificationAction>,
) {
  if (rows.length === 0) return;
  const ids = rows.flatMap((row) => (row.community_id ? [row.community_id] : []));
  const { data, error } = await supabase
    .from("community_invitations")
    .select("community_id, inviter_id, status, created_at")
    .eq("invitee_id", me)
    .in("community_id", ids);
  if (error || !data) return;
  for (const row of rows) {
    const candidates = data.filter(
      (c) => c.community_id === row.community_id && (!row.actor || c.inviter_id === row.actor.id),
    );
    const match = closestRow(candidates, row.created_at);
    const status = match ? toStatus(match.status) : null;
    if (status) out.set(row.id, { kind: "invitation", status });
  }
}

async function transferActions(
  me: string,
  rows: NotificationRow[],
  out: Map<string, NotificationAction>,
) {
  if (rows.length === 0) return;
  const ids = rows.flatMap((row) => (row.community_id ? [row.community_id] : []));
  const { data, error } = await supabase
    .from("community_ownership_transfers")
    .select("community_id, from_user_id, status, created_at")
    .eq("to_user_id", me)
    .in("community_id", ids);
  if (error || !data) return;
  for (const row of rows) {
    const candidates = data.filter(
      (c) => c.community_id === row.community_id && (!row.actor || c.from_user_id === row.actor.id),
    );
    const match = closestRow(candidates, row.created_at);
    const status = match ? toStatus(match.status) : null;
    if (status) out.set(row.id, { kind: "transfer", status });
  }
}

async function ownershipActions(
  me: string,
  rows: NotificationRow[],
  out: Map<string, NotificationAction>,
) {
  if (rows.length === 0) return;
  const ids = rows.flatMap((row) => (row.cubemeet_id ? [row.cubemeet_id] : []));
  const { data, error } = await supabase
    .from("cubemeet_ownership_offers")
    .select("cubemeet_id, from_user_id, status, created_at")
    .eq("to_user_id", me)
    .in("cubemeet_id", ids);
  if (error || !data) return;
  for (const row of rows) {
    const candidates = data.filter(
      (c) => c.cubemeet_id === row.cubemeet_id && (!row.actor || c.from_user_id === row.actor.id),
    );
    const match = closestRow(candidates, row.created_at);
    const status = match ? toStatus(match.status) : null;
    if (status) out.set(row.id, { kind: "ownership", status });
  }
}

async function cubemeetActions(
  me: string,
  rows: NotificationRow[],
  out: Map<string, NotificationAction>,
) {
  if (rows.length === 0) return;
  const ids = rows.flatMap((row) => (row.cubemeet_id ? [row.cubemeet_id] : []));
  const { data, error } = await supabase
    .from("cubemeet_invitations")
    .select("cubemeet_id, event_code, status, created_at")
    .eq("invitee_id", me)
    .in("cubemeet_id", ids);
  if (error || !data) return;
  for (const row of rows) {
    const candidates = data.filter(
      (c) => c.cubemeet_id === row.cubemeet_id && c.event_code === (row.event?.code ?? null),
    );
    const match = closestRow(candidates, row.created_at);
    const status = match ? toStatus(match.status) : null;
    if (status) out.set(row.id, { kind: "cubemeet", status });
  }
}

// A declined friend request is deleted by the database, so a missing row reads as "closed".
async function friendActions(
  me: string,
  rows: NotificationRow[],
  out: Map<string, NotificationAction>,
) {
  if (rows.length === 0) return;
  const actorIds = rows.flatMap((row) => (row.actor ? [row.actor.id] : []));
  const { data, error } = await supabase
    .from("friendships")
    .select("requester_id, status, created_at")
    .eq("addressee_id", me)
    .in("requester_id", actorIds);
  if (error || !data) return;
  for (const row of rows) {
    if (!row.actor) continue;
    const mine = data.filter((c) => c.requester_id === row.actor?.id);
    if (mine.some((c) => c.status === "accepted")) {
      out.set(row.id, { kind: "friend", status: "accepted" });
      continue;
    }
    const pending = closestRow(
      mine.filter((c) => c.status === "pending"),
      row.created_at,
    );
    out.set(row.id, { kind: "friend", status: pending ? "pending" : "closed" });
  }
}

// How each answerable notification stands now (keyed by notification id). A query that fails
// leaves its rows without an entry, so they show no buttons instead of wrong ones.
async function loadActions(rows: NotificationRow[]): Promise<Map<string, NotificationAction>> {
  const out = new Map<string, NotificationAction>();
  const me = rows[0]?.user_id;
  if (!me) return out;
  await Promise.all([
    invitationActions(
      me,
      rows.filter((row) => row.type === "community_invitation_received" && row.community_id),
      out,
    ),
    transferActions(
      me,
      rows.filter((row) => row.type === "community_transfer_received" && row.community_id),
      out,
    ),
    ownershipActions(
      me,
      rows.filter((row) => row.type === "ownership_offer_received" && row.cubemeet_id),
      out,
    ),
    cubemeetActions(
      me,
      rows.filter((row) => row.type === "cubemeet_invitation_received" && row.cubemeet_id),
      out,
    ),
    friendActions(
      me,
      rows.filter((row) => row.type === "friend_request_received" && row.actor),
      out,
    ),
  ]);
  return out;
}

// Counts unread notifications with a head-only count query (no rows are downloaded). Row level
// security already limits the rows to the recipient. Returns null on any error, so the bell
// keeps its old badge instead of showing a wrong number.
export async function fetchUnreadCount(userId: string): Promise<number | null> {
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);

  if (error || count === null) return null;
  return count;
}

// The newest notifications first, each with its sender, community and (for the ones that ask for
// an answer) their current state. Returns null on any error of the main query.
export async function fetchNotifications(): Promise<NotificationItem[] | null> {
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, user_id, type, created_at, read_at, community_id, cubemeet_id, round_number, actor:profiles!notifications_actor_id_fkey(id, display_name, avatar_path), community:communities!notifications_community_id_fkey(name), cubemeet:cubemeets(name), event:event_catalog(code, name)",
    )
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) return null;

  const rows = data as unknown as NotificationRow[];
  const actions = await loadActions(rows);
  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    createdAt: row.created_at,
    readAt: row.read_at,
    actor: row.actor
      ? {
          id: row.actor.id,
          displayName: row.actor.display_name,
          avatarPath: row.actor.avatar_path,
        }
      : null,
    communityId: row.community_id,
    communityName: row.community?.name ?? null,
    cubemeetId: row.cubemeet_id,
    cubemeetName: row.cubemeet?.name ?? null,
    eventName: row.event?.name ?? null,
    eventCode: row.event?.code ?? null,
    roundNumber: row.round_number,
    action: actions.get(row.id) ?? null,
  }));
}

// The three actions below return true when the database accepted the change and false on any
// error. The database functions only act on the caller's own notifications.
export async function markNotificationRead(notificationId: string): Promise<boolean> {
  const { error } = await supabase.rpc("mark_notification_read", {
    p_notification_id: notificationId,
  });
  return !error;
}

export async function markAllNotificationsRead(): Promise<boolean> {
  const { error } = await supabase.rpc("mark_all_notifications_read");
  return !error;
}

export async function clearAllNotifications(): Promise<boolean> {
  const { error } = await supabase.rpc("clear_notifications");
  return !error;
}
