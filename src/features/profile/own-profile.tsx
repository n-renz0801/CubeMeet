import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Page } from "@/components/ui/page";
import { Presence } from "@/components/ui/presence";
import { ErrorBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { updateAccountProfile } from "@/features/auth/account-store";
import { GlassPill, PillButton } from "@/features/cubemeets/live/live-header";
import { usePageLoad, type PageLoad } from "@/features/cubemeets/page-load";
import { fetchRequestCount } from "@/features/friends/friends-api";
import { fetchPerson, type PersonData } from "@/features/friends/people-api";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

import { EditProfileSheet } from "./edit-profile-sheet";
import { FriendsPill } from "./friends-pill";
import { lowStage, ProfileStage } from "./profile-stage";
import { useProfileParts } from "./use-profile-parts";

type Own = PersonData & { requests: number };

async function fetchOwn(userId: string): Promise<PageLoad<Own>> {
  const [person, requests] = await Promise.all([
    fetchPerson(userId, userId),
    fetchRequestCount(userId),
  ]);
  if (person.kind !== "ok") return { kind: "error" };
  const { displayName, username, avatarPath } = person.data.profile;
  // Keeps the name and picture in the list of accounts current.
  updateAccountProfile(userId, { displayName, username, avatarPath }).catch(() => {});
  return { kind: "ready", ...person.data, requests: requests ?? 0 };
}

// The Profile tab: who you are, your friends behind the faces, and your times.
export function OwnProfile({ userId }: { userId: string }) {
  const insets = useSafeAreaInsets();
  const { state, outOfDate, refresh, retry } = usePageLoad(
    useCallback(() => fetchOwn(userId), [userId]),
  );
  const parts = useProfileParts(userId, true);
  const { refresh: refreshTimes } = parts;
  const refreshAll = useCallback(
    () => Promise.all([refresh(), refreshTimes()]),
    [refresh, refreshTimes],
  );
  useRefreshOnReturn(refreshAll, {
    failed: state.kind === "error" || outOfDate || parts.failed,
  });
  const pull = usePullRefresh(refreshAll);
  const [editing, setEditing] = useState(false);

  // A new request, or an answer to one of yours.
  const { changeTick } = useUnreadNotifications();
  const seen = useRef(changeTick);
  useEffect(() => {
    if (seen.current === changeTick) return;
    seen.current = changeTick;
    void refresh();
  }, [changeTick, refresh]);

  const ready = state.kind === "ready" ? state : null;
  const failed = state.kind === "error" || state.kind === "notFound";

  return (
    <Page
      tab
      outOfDate={outOfDate || parts.outOfDate}
      {...pull}
      shrinking={{
        low: lowStage(insets),
        part: parts.part,
        stage: (shrink) => (
          <ProfileStage
            person={ready?.profile ?? null}
            left={
              ready ? (
                <FriendsPill
                  friends={ready.friends}
                  count={ready.friendCount}
                  requests={ready.requests}
                  onPress={() => router.push("/friends")}
                />
              ) : null
            }
            right={
              <GlassPill>
                {ready ? (
                  <PillButton
                    icon="pencil"
                    size={22}
                    label="Edit profile"
                    onPress={() => setEditing(true)}
                  />
                ) : null}
                <PillButton
                  icon="gear"
                  size={25}
                  label="Settings"
                  onPress={() => router.push("/settings")}
                />
              </GlassPill>
            }
            part={parts.part}
            onPart={parts.setPart}
            shrink={shrink}
          />
        ),
      }}
      list={failed ? undefined : parts.list}
    >
      {failed ? (
        <ErrorBlock title={"Couldn\u2019t load your profile"} onRetry={retry} />
      ) : (
        parts.content
      )}
      <Presence>
        {editing && ready ? (
          <EditProfileSheet
            userId={userId}
            profile={ready.profile}
            onClose={() => setEditing(false)}
            onChanged={refresh}
          />
        ) : null}
      </Presence>
    </Page>
  );
}
