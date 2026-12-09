import { supabase } from "@/lib/supabase";

// One notification as the Notifications screen needs it. `actor` is the person who caused it
// (sent or accepted the friend request, sent the invitation or the ownership offer). It is null
// when that person's account is deleted, because the profiles policy hides deleted accounts.
// `communityId` and `communityName` are set for the community types; a deleted community takes
// its notifications with it (the column cascades), so a row never points at a missing page.
export type NotificationItem = {
  id: string;
  type: string;
  createdAt: string;
  readAt: string | null;
  actor: { id: string; displayName: string; avatarPath: string | null } | null;
  communityId: string | null;
  communityName: string | null;
};

type ActorRow = { id: string; display_name: string; avatar_path: string | null };
type NotificationRow = {
  id: string;
  type: string;
  created_at: string;
  read_at: string | null;
  community_id: string | null;
  actor: ActorRow | null;
  community: { name: string } | null;
};

// How many of the newest notifications the screen loads. There is no paging yet.
const LIST_LIMIT = 100;

// The types whose row opens a community page (slice 3e).
const COMMUNITY_TYPES = ["community_invitation_received", "community_transfer_received"];

// The community page a tap on this notification opens, or null when it opens something else.
export function communityIdToOpen(item: NotificationItem): string | null {
  return COMMUNITY_TYPES.includes(item.type) ? item.communityId : null;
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

// The newest notifications first, each with its sender and community. Returns null on any error.
export async function fetchNotifications(): Promise<NotificationItem[] | null> {
  const { data, error } = await supabase
    .from("notifications")
    .select(
      "id, type, created_at, read_at, community_id, actor:profiles!notifications_actor_id_fkey(id, display_name, avatar_path), community:communities!notifications_community_id_fkey(name)",
    )
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);

  if (error || !data) return null;

  const rows = data as unknown as NotificationRow[];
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
  }));
}

// The four actions below return true when the database accepted the change and false on any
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

export async function deleteNotification(notificationId: string): Promise<boolean> {
  const { error } = await supabase.rpc("delete_notification", {
    p_notification_id: notificationId,
  });
  return !error;
}

export async function clearAllNotifications(): Promise<boolean> {
  const { error } = await supabase.rpc("clear_notifications");
  return !error;
}
