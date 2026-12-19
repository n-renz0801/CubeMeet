import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { HEADER_END, HEADER_OVERLAP, HEADER_START } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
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

// Same values as the `primary` and `error` tokens (icons and the spinner need plain strings).
const PRIMARY = "#2457F5";
const ERROR = "#C62828";
// Header button fills. Clear all is navy at 30 percent with white text (about 6:1 on the
// gradient) because white at 20 percent measured below 4.5:1; see the decisions file.
const CLEAR_FILL = "rgba(11,31,102,0.30)";
const DIMMED_FILL = "rgba(255,255,255,0.20)";
const DIMMED_TEXT = "rgba(255,255,255,0.65)";
const GENERIC_FAILED = "Couldn\u2019t update. Try again.";

// The list is stored with the user it belongs to, so after a sign-out and a sign-in as someone
// else the old list is never shown.
type Loaded = { userId: string; items: NotificationItem[] };

function StateCard({ children }: { children: ReactNode }) {
  return <View className="items-center rounded-[20px] bg-card px-6 py-8">{children}</View>;
}

type GroupProps = {
  title: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  items: NotificationItem[];
  expandedId: string | null;
  onOpen: (item: NotificationItem) => void;
  onOpenMenu: (id: string) => void;
  onCloseMenu: () => void;
  onDelete: (item: NotificationItem) => void;
  onAnswer: (item: NotificationItem, accept: boolean) => void;
};

// One section of the list: a heading with one icon and a count, then a white group of rows.
function NotificationGroup({
  title,
  icon,
  items,
  expandedId,
  onOpen,
  onOpenMenu,
  onCloseMenu,
  onDelete,
  onAnswer,
}: GroupProps) {
  if (items.length === 0) return null;
  return (
    <View className="mb-5">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Ionicons name={icon} size={20} color={PRIMARY} />
        <Text accessibilityRole="header" className="font-heading text-lg text-ink">
          {title}
        </Text>
        <View className="rounded-full bg-ink/10 px-2.5 py-0.5">
          <Text className="font-body-medium text-xs text-gray-600">
            {items.length > 99 ? "99+" : items.length}
          </Text>
        </View>
      </View>
      <View className="overflow-hidden rounded-[20px] bg-card">
        {items.map((item, index) => (
          <NotificationRow
            key={item.id}
            item={item}
            isFirst={index === 0}
            expanded={expandedId === item.id}
            onOpen={() => onOpen(item)}
            onOpenMenu={() => onOpenMenu(item.id)}
            onCloseMenu={onCloseMenu}
            onDelete={() => onDelete(item)}
            onAnswer={(accept) => onAnswer(item, accept)}
          />
        ))}
      </View>
    </View>
  );
}

// The Notifications screen (approved pictures p4-02 and p4-03, slice 4b-3, and the inline-action
// design approved on 9 Dec 2026). The rows are grouped into Communities and Friends. A row that
// asks for an answer (friend request, invitation, ownership offer) has Accept and Decline in the
// row; after the answer a status chip replaces them. A tap on a row marks it read and opens the
// sender's profile (slice 4c), or the community page for an invitation or an ownership offer.
export function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const { changeTick, refresh } = useUnreadNotifications();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  // What the person answered on this screen, by notification id. It wins over the loaded state,
  // because a declined friend request is deleted by the database and a reload could not say
  // "Declined" any more.
  const [answered, setAnswered] = useState<Record<string, ActionStatus>>({});

  // The header is blue behind the status bar, so its icons turn white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  // Loads the list when the screen opens, when the database reports a change (changeTick) and
  // after a failed action or a tap on Try again (reloadTick). A reload that fails keeps the list
  // that is already on screen.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchNotifications().then((result) => {
      if (cancelled) return;
      if (result) {
        setLoaded({ userId, items: result });
        setLoadFailed(false);
      } else {
        setLoadFailed(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [userId, changeTick, reloadTick]);

  const items = userId && loaded && loaded.userId === userId ? loaded.items : null;
  const unreadCount = items ? items.filter((item) => item.readAt === null).length : 0;
  const showButtons = items !== null && items.length > 0;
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
    setReloadTick((tick) => tick + 1);
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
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

  async function handleClearAll() {
    setClearing(true);
    setActionError(null);
    const ok = await clearAllNotifications();
    setClearing(false);
    setConfirmingClear(false);
    if (ok) {
      setExpandedId(null);
      updateItems(() => []);
      refresh();
    } else {
      showUpdateFailed();
    }
  }

  function handleTryAgain() {
    setLoadFailed(false);
    setReloadTick((tick) => tick + 1);
  }

  const markAllDisabled = unreadCount === 0;

  let body: ReactNode;
  if (!userId) {
    body = (
      <StateCard>
        <Text className="text-center font-body text-base text-gray-600">
          Log in to see your notifications.
        </Text>
      </StateCard>
    );
  } else if (shown === null && loadFailed) {
    body = (
      <StateCard>
        <View className="flex-row items-center gap-2">
          <Ionicons name="alert-circle-outline" size={20} color={ERROR} />
          <Text accessibilityRole="alert" className="font-body text-base text-error">
            {"Couldn't load. Try again."}
          </Text>
        </View>
        <View className="mt-4 w-40">
          <Button label="Try again" variant="tonal" onPress={handleTryAgain} />
        </View>
      </StateCard>
    );
  } else if (shown === null) {
    body = (
      <StateCard>
        <ActivityIndicator accessibilityLabel="Loading notifications" color={PRIMARY} />
      </StateCard>
    );
  } else if (shown.length === 0) {
    body = (
      <StateCard>
        <Ionicons name="notifications-outline" size={28} color={PRIMARY} />
        <Text className="mt-2 text-center font-body-semibold text-xl text-ink">
          No notifications
        </Text>
        <Text className="mt-1 text-center font-body text-base text-gray-600">
          Friend requests and replies show up here.
        </Text>
      </StateCard>
    );
  } else {
    const groupProps = {
      expandedId,
      onOpen: handleOpen,
      onOpenMenu: setExpandedId,
      onCloseMenu: () => setExpandedId(null),
      onDelete: handleDelete,
      onAnswer: handleAnswer,
    };
    body = (
      <>
        {actionError ? (
          <Text accessibilityRole="alert" className="mb-3 px-1 font-body text-sm text-error">
            {actionError}
          </Text>
        ) : null}
        <NotificationGroup
          title="Communities"
          icon="people-outline"
          items={shown.filter((item) => isCommunityNotification(item.type))}
          {...groupProps}
        />
        <NotificationGroup
          title="Cubemeets"
          icon="cube-outline"
          items={shown.filter((item) => isCubemeetNotification(item.type))}
          {...groupProps}
        />
        <NotificationGroup
          title="Friends"
          icon="person-add-outline"
          items={shown.filter(
            (item) => !isCommunityNotification(item.type) && !isCubemeetNotification(item.type),
          )}
          {...groupProps}
        />
      </>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <LinearGradient
        colors={[HEADER_START, HEADER_END]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ paddingTop: insets.top + 8, paddingBottom: HEADER_OVERLAP + 16 }}
      >
        <View className="w-full max-w-[420px] self-center px-5">
          <View className="flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={goBack}
              hitSlop={2}
              className="h-11 w-11 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
            >
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </Pressable>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className="flex-1 font-heading text-2xl text-on-primary"
            >
              Notifications
            </Text>
            {unreadCount > 0 ? (
              <View
                accessible
                accessibilityLabel={(unreadCount > 99 ? "99+" : unreadCount) + " unread"}
                className="rounded-full bg-white/20 px-3 py-1"
              >
                <Text className="font-body-medium text-sm text-on-primary">
                  {(unreadCount > 99 ? "99+" : unreadCount) + " new"}
                </Text>
              </View>
            ) : null}
          </View>
          {showButtons ? (
            <View className="mt-4 flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mark all read"
                accessibilityState={{ disabled: markAllDisabled }}
                onPress={markAllDisabled ? undefined : handleMarkAllRead}
                className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl active:opacity-90"
                style={{ backgroundColor: markAllDisabled ? DIMMED_FILL : "#FFFFFF" }}
              >
                <Ionicons
                  name="checkmark-done-outline"
                  size={20}
                  color={markAllDisabled ? DIMMED_TEXT : HEADER_START}
                />
                <Text
                  className="font-body-semibold text-base"
                  style={{ color: markAllDisabled ? DIMMED_TEXT : HEADER_START }}
                >
                  Mark all read
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear all"
                onPress={() => setConfirmingClear(true)}
                className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl active:opacity-90"
                style={{ backgroundColor: CLEAR_FILL }}
              >
                <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
                <Text className="font-body-semibold text-base text-on-primary">Clear all</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </LinearGradient>

      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-4">{body}</View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmingClear}
        title="Clear all notifications?"
        message="This removes every notification, read or not. Friend requests are not affected."
        confirmLabel="Clear all"
        onCancel={() => setConfirmingClear(false)}
        onConfirm={handleClearAll}
        loading={clearing}
      />
    </View>
  );
}
