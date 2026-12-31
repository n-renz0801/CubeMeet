import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { SectionHeading } from "@/components/ui/section-heading";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { respondToCommunityInvitation } from "@/features/communities/community-invitations-api";
import { respondToOwnershipTransfer } from "@/features/communities/community-transfers-api";
import { respondToCubemeetInvitation } from "@/features/cubemeets/cubemeet-invitations-api";
import { respondToOffer } from "@/features/cubemeets/ownership-offers-api";
import { useJoin } from "@/features/cubemeets/use-join";
import { runFriendAction } from "@/features/friends/people-api";
import { feel } from "@/lib/feel";

import { NotificationRow } from "./notification-row";
import { isToday } from "./notification-time";
import {
  clearAllNotifications,
  communityIdToOpen,
  cubemeetIdToOpen,
  eventCodeToOpen,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type ActionStatus,
  type NotificationItem,
} from "./notifications-api";
import { useUnreadNotifications } from "./notifications-provider";

const UPDATE_FAILED = "Couldn\u2019t update. Try again.";
const ANSWER_FAILED = "Couldn\u2019t send your answer. Try again.";

// The list is stored with the user it belongs to, so after a sign-out and a sign-in as someone
// else the old list is never shown.
type Loaded = { userId: string; items: NotificationItem[] };

type Entry = { heading: string; first: boolean } | { item: NotificationItem; last: boolean };

// One list: what waits for an answer, then the news of today and what is older, each under its heading.
function entriesOf(items: NotificationItem[]): Entry[] {
  const waits = (item: NotificationItem) => item.action?.status === "pending";
  const news = items.filter((item) => !waits(item));
  const groups = [
    { heading: "Waiting for you", own: items.filter(waits) },
    { heading: "Today", own: news.filter((item) => isToday(item.createdAt)) },
    { heading: "Earlier", own: news.filter((item) => !isToday(item.createdAt)) },
  ].filter(({ own }) => own.length > 0);
  return groups.flatMap(({ heading, own }, group): Entry[] => [
    { heading, first: group === 0 },
    ...own.map((item, index) => ({ item, last: index === own.length - 1 })),
  ]);
}

type AnswerResult = { ok: true } | { ok: false; message: string };

async function sendAnswer(item: NotificationItem, accept: boolean): Promise<AnswerResult> {
  const failed = { ok: false, message: ANSWER_FAILED } as const;
  const kind = item.action?.kind;
  if (kind === "invitation" && item.communityId) {
    return (await respondToCommunityInvitation(item.communityId, accept)).ok
      ? { ok: true }
      : failed;
  }
  if (kind === "transfer" && item.communityId) {
    return (await respondToOwnershipTransfer(item.communityId, accept)).ok ? { ok: true } : failed;
  }
  if (kind === "ownership" && item.cubemeetId) {
    const result = await respondToOffer(item.cubemeetId, accept);
    if (result.ok) return result;
    return result.closed ? { ok: false, message: "This is no longer open." } : failed;
  }
  if (kind === "cubemeet" && item.cubemeetId) {
    return respondToCubemeetInvitation(item.cubemeetId, accept, item.eventCode);
  }
  if (kind === "friend" && item.actor) {
    return runFriendAction(accept ? "accept" : "decline", item.actor.id);
  }
  return failed;
}

// Everything that happened, newest first. A tap opens the person, the community or the Cubemeet and marks
// it as read.
export function NotificationsScreen() {
  const { session, isLoading } = useSession();
  const userId = session?.user.id ?? null;
  const { changeTick, refresh } = useUnreadNotifications();

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // Only the newest read may change the list.
  const latest = useRef(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [answering, setAnswering] = useState<{ id: string; accept: boolean } | null>(null);
  // What the person answered on this screen, by notification id. It wins over the loaded state, because
  // a declined friend request is deleted by the database and a reload could not say so any more.
  const [answered, setAnswered] = useState<Record<string, ActionStatus>>({});

  // Loads the list when the screen opens, when the database reports a change (changeTick) and after a
  // failed action or a pull to refresh. A reload that fails keeps the list that is on screen.
  const load = useCallback(() => {
    if (!userId) return Promise.resolve();
    const call = ++latest.current;
    return fetchNotifications().then((result) => {
      if (call !== latest.current) return;
      if (result) setLoaded({ userId, items: result });
      setLoadFailed(result === null);
    });
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load, changeTick]);
  const pull = usePullRefresh(load);

  const items =
    userId && loaded?.userId === userId
      ? loaded.items.map((item) => {
          const status = answered[item.id];
          return status && item.action ? { ...item, action: { ...item.action, status } } : item;
        })
      : null;
  const some = items !== null && items.length > 0;

  function markRead(which: (item: NotificationItem) => boolean) {
    const now = new Date().toISOString();
    setLoaded(
      (before) =>
        before && {
          ...before,
          items: before.items.map((item) =>
            item.readAt === null && which(item) ? { ...item, readAt: now } : item,
          ),
        },
    );
  }

  // Shown at once; when the database refuses, the real list comes back.
  async function settle(saved: Promise<boolean>) {
    setProblem(null);
    if (await saved) refresh();
    else {
      setProblem(UPDATE_FAILED);
      void load();
    }
  }

  function open(item: NotificationItem) {
    const communityId = communityIdToOpen(item);
    const cubemeetId = cubemeetIdToOpen(item);
    if (communityId) {
      router.push({ pathname: "/communities/[id]", params: { id: communityId } });
    } else if (cubemeetId) {
      const event = eventCodeToOpen(item);
      const params = event ? { id: cubemeetId, event } : { id: cubemeetId };
      router.push({ pathname: "/cubemeet", params });
    } else if (item.actor) {
      // A deleted account has no page: then the tap only marks the row as read.
      router.push({ pathname: "/users/[id]", params: { id: item.actor.id } });
    }
    if (item.readAt !== null) return;
    markRead(({ id }) => id === item.id);
    void settle(markNotificationRead(item.id));
  }

  // A yes to a whole Cubemeet: it asks which events first. Closing that leaves the invitation open.
  const join = useJoin({
    visitor: false,
    onChanged: async () => {
      await load();
      refresh();
    },
  });

  // The row keeps its place until the answer is in, then it moves to the news.
  async function answer(item: NotificationItem, accept: boolean) {
    if (answering || join.busyId !== null) return;
    setProblem(null);
    if (accept && item.action?.kind === "cubemeet" && item.cubemeetId && !item.eventCode) {
      void join.join({ id: item.cubemeetId, invited: true });
      return;
    }
    setAnswering({ id: item.id, accept });
    const result = await sendAnswer(item, accept);
    setAnswering(null);
    if (!result.ok) {
      setProblem(result.message);
      void load();
      return;
    }
    feel.done();
    setAnswered((before) => ({ ...before, [item.id]: accept ? "accepted" : "declined" }));
    markRead(({ id }) => id === item.id);
    if (item.readAt === null) await markNotificationRead(item.id);
    refresh();
  }

  const clear = useConfirmAction<true>(
    async () => ({ ok: await clearAllNotifications(), message: UPDATE_FAILED }),
    () => {
      setLoaded((before) => before && { ...before, items: [] });
      refresh();
    },
  );

  let body: ReactNode = null;
  if (!userId && !isLoading) {
    body = (
      <LogInPrompt title="Log in to see what is new" line="Invitations and news show up here." />
    );
  } else if (items === null) {
    body = loadFailed ? (
      <ErrorBlock
        onRetry={() => {
          setLoadFailed(false);
          void load();
        }}
      />
    ) : (
      <LoadingRows label="Loading notifications" />
    );
  } else if (!some) {
    body = (
      <StateBlock art="first" title="All caught up" line="Invitations and news show up here." />
    );
  }

  function row(entry: Entry): ReactElement {
    if ("heading" in entry) {
      return (
        <View className={"px-5" + (entry.first ? "" : " pt-6")}>
          <SectionHeading title={entry.heading} />
        </View>
      );
    }
    const { item, last } = entry;
    const mine = answering?.id === item.id;
    const joining =
      join.busyId !== null &&
      join.busyId === item.cubemeetId &&
      item.action?.kind === "cubemeet" &&
      !item.eventCode;
    return (
      <NotificationRow
        item={item}
        last={last}
        answering={joining ? "accept" : mine ? (answering.accept ? "accept" : "decline") : null}
        locked={answering !== null || join.busyId !== null}
        onOpen={() => open(item)}
        onAnswer={(accept) => void answer(item, accept)}
      />
    );
  }

  return (
    <Page
      toolbar={
        <Toolbar
          title="Notifications"
          onBack={() => goBackOr("/")}
          right={
            items?.some((item) => item.readAt === null) ? (
              <RoundButton
                icon="check"
                label="Mark all as read"
                onPress={() => {
                  markRead(() => true);
                  void settle(markAllNotificationsRead());
                }}
              />
            ) : undefined
          }
        />
      }
      outOfDate={loadFailed && items !== null}
      {...(userId ? pull : {})}
      list={
        some
          ? {
              items: entriesOf(items),
              keyOf: (entry) => ("heading" in entry ? entry.heading : entry.item.id),
              row,
              end: (
                <View className="pt-7">
                  <Button
                    label="Clear all"
                    variant="danger"
                    large
                    onPress={() => clear.ask(true)}
                  />
                </View>
              ),
            }
          : undefined
      }
    >
      {problem ? (
        <View className="mb-5">
          <FormError message={problem} />
        </View>
      ) : null}
      {body}
      <ConfirmDialog
        {...clear.dialog}
        title="Clear all notifications?"
        message="Read and unread. Friend requests stay open."
        confirmLabel="Clear all"
      />
      {join.overlays}
    </Page>
  );
}
