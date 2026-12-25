import type { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { View } from "react-native";

import { ActionMenu, MenuButton } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { RowSkeleton } from "@/components/ui/row-skeleton";
import { goBackOr, Screen } from "@/components/ui/screen";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { respondToCommunityInvitation } from "@/features/communities/community-invitations-api";
import { respondToOwnershipTransfer } from "@/features/communities/community-transfers-api";
import { respondToOffer } from "@/features/cubemeets/ownership-offers-api";
import { runFriendAction } from "@/features/friends/people-api";

import { NotificationRow } from "./notification-row";
import {
  clearAllNotifications,
  communityIdToOpen,
  cubemeetIdToOpen,
  deleteNotification,
  fetchNotifications,
  isCommunityNotification,
  isCubemeetNotification,
  markAllNotificationsRead,
  markNotificationRead,
  type ActionStatus,
  type NotificationItem,
} from "./notifications-api";
import { useUnreadNotifications } from "./notifications-provider";

const GENERIC_FAILED = "Couldn\u2019t update. Try again.";

// The list is stored with the user it belongs to, so after a sign-out and a sign-in as someone
// else the old list is never shown.
type Loaded = { userId: string; items: NotificationItem[] };

type GroupInfo = { title: string; icon: ComponentProps<typeof Ionicons>["name"] };
type ListItem = { group: GroupInfo; count: number } | { item: NotificationItem };

const GROUPS: (GroupInfo & { holds: (item: NotificationItem) => boolean })[] = [
  { title: "Communities", icon: "people", holds: (item) => isCommunityNotification(item.type) },
  { title: "Cubemeets", icon: "cube", holds: (item) => isCubemeetNotification(item.type) },
  {
    title: "Friends",
    icon: "person-add",
    holds: (item) => !isCommunityNotification(item.type) && !isCubemeetNotification(item.type),
  },
];

// One list: the heading of each group that has something in it, then its notifications.
function toListItems(items: NotificationItem[]): ListItem[] {
  return GROUPS.flatMap((group): ListItem[] => {
    const own = items.filter(group.holds);
    return own.length === 0 ? [] : [{ group, count: own.length }, ...own.map((item) => ({ item }))];
  });
}

// The Notifications screen (approved pictures p4-02 and p4-03, slice 4b-3, and the inline-action
// design approved on 9 Dec 2026). The rows are grouped into Communities and Friends. A row that
// asks for an answer (friend request, invitation, ownership offer) has Accept and Decline in the
// row; after the answer a status chip replaces them. A tap on a row marks it read and opens the
// sender's profile (slice 4c), or the community page for an invitation or an ownership offer.
export function NotificationsScreen() {
  const { session, isLoading } = useSession();
  const userId = session?.user.id ?? null;
  const { changeTick, refresh } = useUnreadNotifications();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // Only the newest read may change the list.
  const latest = useRef(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // What the person answered on this screen, by notification id. It wins over the loaded state,
  // because a declined friend request is deleted by the database and a reload could not say
  // "Declined" any more.
  const [answered, setAnswered] = useState<Record<string, ActionStatus>>({});

  // Loads the list when the screen opens, when the database reports a change (changeTick) and
  // after a failed action, a pull to refresh or a tap on Try again. A reload that fails keeps the
  // list that is already on screen.
  const load = useCallback(() => {
    if (!userId) return Promise.resolve();
    const call = ++latest.current;
    return fetchNotifications().then((result) => {
      if (call !== latest.current) return;
      if (result) {
        setLoaded({ userId, items: result });
        setLoadFailed(false);
      } else {
        setLoadFailed(true);
      }
    });
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load, changeTick]);
  const pull = usePullRefresh(load);

  const items = userId && loaded && loaded.userId === userId ? loaded.items : null;
  const unreadCount = items ? items.filter((item) => item.readAt === null).length : 0;
  const shown = items
    ? items.map((item) => {
        const status = answered[item.id];
        return status && item.action ? { ...item, action: { ...item.action, status } } : item;
      })
    : null;

  function updateItems(change: (list: NotificationItem[]) => NotificationItem[]) {
    setLoaded((prev) => (prev ? { ...prev, items: change(prev.items) } : prev));
  }

  // An action that the database refused: say so and reload the real list.
  function showUpdateFailed(message: string = GENERIC_FAILED) {
    setActionError(message);
    void load();
  }

  async function handleOpen(item: NotificationItem) {
    setExpandedId(null);
    // An invitation or an ownership offer opens the community page. Every other type opens the
    // sender's profile; a deleted account has no id, and then the tap only marks the row read.
    const communityId = communityIdToOpen(item);
    const cubemeetId = cubemeetIdToOpen(item);
    const senderId = item.actor?.id ?? null;
    if (communityId) {
      router.push({ pathname: "/communities/[id]", params: { id: communityId } });
    } else if (cubemeetId) {
      router.push({ pathname: "/cubemeet", params: { id: cubemeetId } });
    } else if (senderId) {
      router.push({ pathname: "/users/[id]", params: { id: senderId } });
    }
    if (item.readAt !== null) return;
    setActionError(null);
    const now = new Date().toISOString();
    updateItems((list) => list.map((row) => (row.id === item.id ? { ...row, readAt: now } : row)));
    const ok = await markNotificationRead(item.id);
    if (ok) refresh();
    else showUpdateFailed();
  }

  // Accept or Decline inside a row. The row changes at once (the buttons become a status chip and
  // the row counts as read); a refused answer puts the real state back and says so.
  async function handleAnswer(item: NotificationItem, accept: boolean) {
    const action = item.action;
    if (!action || action.status !== "pending") return;
    setExpandedId(null);
    setActionError(null);
    const next: ActionStatus = accept ? "accepted" : "declined";
    const now = new Date().toISOString();
    setAnswered((prev) => ({ ...prev, [item.id]: next }));
    updateItems((list) =>
      list.map((row) =>
        row.id === item.id && row.readAt === null ? { ...row, readAt: now } : row,
      ),
    );

    let ok = false;
    let message: string | null = null;
    if (action.kind === "invitation" && item.communityId) {
      ok = (await respondToCommunityInvitation(item.communityId, accept)).ok;
    } else if (action.kind === "transfer" && item.communityId) {
      ok = (await respondToOwnershipTransfer(item.communityId, accept)).ok;
    } else if (action.kind === "ownership" && item.cubemeetId) {
      const result = await respondToOffer(item.cubemeetId, accept);
      ok = result.ok;
      if (!result.ok && result.closed) message = "This offer is no longer open.";
    } else if (action.kind === "friend" && item.actor) {
      const result = await runFriendAction(accept ? "accept" : "decline", item.actor.id);
      ok = result.ok;
      if (!result.ok) message = result.message;
    }

    if (!ok) {
      setAnswered((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      showUpdateFailed(message ?? GENERIC_FAILED);
      return;
    }
    if (item.readAt === null) await markNotificationRead(item.id);
    refresh();
  }

  async function handleDelete(item: NotificationItem) {
    setExpandedId(null);
    setActionError(null);
    updateItems((list) => list.filter((row) => row.id !== item.id));
    const ok = await deleteNotification(item.id);
    if (ok) refresh();
    else showUpdateFailed();
  }

  async function handleMarkAllRead() {
    if (unreadCount === 0) return;
    setExpandedId(null);
    setActionError(null);
    const now = new Date().toISOString();
    updateItems((list) => list.map((row) => (row.readAt === null ? { ...row, readAt: now } : row)));
    const ok = await markAllNotificationsRead();
    if (ok) refresh();
    else showUpdateFailed();
  }

  const clear = useConfirmAction<true>(
    async () => ({ ok: await clearAllNotifications(), message: GENERIC_FAILED }),
    () => {
      setExpandedId(null);
      updateItems(() => []);
      refresh();
    },
  );

  function handleTryAgain() {
    setLoadFailed(false);
    void load();
  }

  let body: ReactNode;
  if (!userId && !isLoading) {
    body = (
      <LogInPrompt
        icon="notifications"
        title="Log in to see your notifications"
        line="Invitations and friend requests show up here."
      />
    );
  } else if (shown === null && loadFailed) {
    body = <ErrorBlock onRetry={handleTryAgain} />;
  } else if (shown === null) {
    body = <RowSkeleton label="Loading notifications" rows={4} />;
  } else if (shown.length === 0) {
    body = (
      <StateBlock
        icon="notifications"
        title="No notifications"
        line="Requests, invitations and news about your Cubemeets show up here."
      />
    );
  } else {
    body = actionError ? <FormError message={actionError} /> : null;
  }

  function row(entry: ListItem, index: number): ReactElement {
    if ("group" in entry) {
      return (
        <View className={"px-4" + (index === 0 ? "" : " border-t border-line pt-6")}>
          <SectionHeading icon={entry.group.icon} title={entry.group.title} count={entry.count} />
        </View>
      );
    }
    const { item } = entry;
    return (
      <NotificationRow
        item={item}
        isFirst={false}
        expanded={expandedId === item.id}
        onOpen={() => void handleOpen(item)}
        onOpenMenu={() => setExpandedId(item.id)}
        onCloseMenu={() => setExpandedId(null)}
        onDelete={() => void handleDelete(item)}
        onAnswer={(accept) => void handleAnswer(item, accept)}
      />
    );
  }

  return (
    <Screen
      title="Notifications"
      onBack={() => goBackOr("/")}
      headerRight={
        shown !== null && shown.length > 0 ? (
          <MenuButton label="More" onHeader onPress={() => setMenuOpen(true)} />
        ) : null
      }
      outOfDate={loadFailed && shown !== null}
      {...pull}
      list={
        shown !== null && shown.length > 0
          ? {
              items: toListItems(shown),
              keyOf: (entry) => ("group" in entry ? entry.group.title : entry.item.id),
              row,
            }
          : undefined
      }
    >
      {body}
      <ActionMenu
        visible={menuOpen}
        title="Notifications"
        onClose={() => setMenuOpen(false)}
        items={[
          {
            label: "Mark all read",
            icon: "checkmark-done",
            detail: unreadCount === 0 ? "Everything is read" : unreadCount + " unread",
            disabled: unreadCount === 0,
            onPress: () => void handleMarkAllRead(),
          },
          { label: "Clear all", icon: "trash", danger: true, onPress: () => clear.ask(true) },
        ]}
      />
      <ConfirmDialog
        {...clear.dialog}
        title="Clear all notifications?"
        message="This removes every notification, read or not. Friend requests are not affected."
        confirmLabel="Clear all"
      />
    </Screen>
  );
}
