import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock, StateBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { useSession } from "@/features/auth/auth-provider";
import { LogInPrompt } from "@/features/auth/log-in-prompt";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

import { ProfileRecords } from "@/features/records/profile-records";
import { colors } from "@/theme/colors";

import { FriendButtonArea } from "./friend-button-area";
import {
  fetchPerson,
  runFriendAction,
  type FriendAction,
  type FriendPreview,
  type PersonData,
} from "./people-api";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; data: PersonData }
  | { kind: "not_found" }
  | { kind: "error" };

function StateCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <View className="items-center px-6 py-8">{children}</View>
    </Card>
  );
}

function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName;
}

type FriendRowProps = {
  person: FriendPreview;
  isFirst: boolean;
  onOpen: () => void;
};

function FriendRow({ person, isFirst, onOpen }: FriendRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        person.username ? person.displayName + ", @" + person.username : person.displayName
      }
      onPress={onOpen}
      className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5"
      style={isFirst ? undefined : { borderTopWidth: 1, borderTopColor: colors.line }}
    >
      <Avatar name={person.displayName} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {person.displayName}
        </Text>
        {person.username ? (
          <Text numberOfLines={1} className="font-body text-sm text-muted">
            @{person.username}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}

// Another person's profile (approved picture p4-04, slice 4c). The signed-in person sees their
// friend button and the person's three newest friends. "See all" waits for the Friends screen
// (slice 4d). Opening your own profile here sends you to the Profile tab.
export function OtherProfileScreen({ userId }: { userId: string }) {
  const { session, isLoading } = useSession();
  const myId = session?.user.id ?? null;
  const isSelf = myId !== null && myId === userId;
  const { refresh } = useUnreadNotifications();

  const [state, setState] = useState<LoadState>({ kind: "loading" });
  // The last read failed. What is on screen stays, marked as out of date.
  const [failed, setFailed] = useState(false);
  const [recordsKey, setRecordsKey] = useState(0);
  // Only the newest read may change the screen.
  const latest = useRef(0);
  const [busy, setBusy] = useState<FriendAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingUnfriend, setConfirmingUnfriend] = useState(false);

  useEffect(() => {
    if (isSelf) router.replace("/profile");
  }, [isSelf]);

  // Loads when the screen opens, after every friend action, on pull to refresh and after a tap on
  // Try again. A reload that fails keeps what is already on screen.
  const load = useCallback(() => {
    if (!myId || isSelf) return Promise.resolve();
    const call = ++latest.current;
    return fetchPerson(myId, userId).then((result) => {
      if (call !== latest.current) return;
      setFailed(result.kind === "error");
      setState((current) => {
        if (result.kind === "ok") return { kind: "ready", data: result.data };
        if (result.kind === "not_found") return { kind: "not_found" };
        return current.kind === "ready" ? current : { kind: "error" };
      });
    });
  }, [myId, userId, isSelf]);

  useEffect(() => {
    void load();
  }, [load]);

  const pull = usePullRefresh(() => {
    setRecordsKey((n) => n + 1);
    return load();
  });

  function retry() {
    setState({ kind: "loading" });
    void load();
  }

  async function runAction(action: FriendAction) {
    setActionError(null);
    setBusy(action);
    const result = await runFriendAction(action, userId);
    setBusy(null);
    setConfirmingUnfriend(false);
    if (!result.ok) setActionError(result.message);
    void load();
    refresh();
  }

  // Unfriend asks first; every other action runs at once.
  function handleAction(action: FriendAction) {
    if (action === "unfriend") setConfirmingUnfriend(true);
    else runAction(action);
  }

  function openPerson(id: string) {
    if (id === myId) router.navigate("/profile");
    else router.push({ pathname: "/users/[id]", params: { id } });
  }

  if (isSelf) return null;

  const data = state.kind === "ready" ? state.data : null;

  let body: ReactNode;
  if (!myId && !isLoading) {
    body = (
      <LogInPrompt
        icon="person"
        title="Log in to see profiles"
        line="Log in to see who people are, their records and their friends."
      />
    );
  } else if (state.kind === "not_found") {
    body = <StateBlock icon="person" title={"This person isn\u2019t available"} />;
  } else if (state.kind === "error") {
    body = <ErrorBlock title={"Couldn\u2019t load this profile"} onRetry={retry} />;
  } else if (data === null) {
    body = (
      <View
        accessible
        accessibilityLabel="Loading profile"
        accessibilityLiveRegion="polite"
        className="gap-3"
      >
        <View className="h-12 rounded-lg bg-bone" />
        <View className="h-[88px] rounded-2xl bg-bone" />
      </View>
    );
  } else {
    body = (
      <View>
        <FriendButtonArea relationship={data.relationship} busy={busy} onAction={handleAction} />
        {actionError ? <FormError message={actionError} /> : null}

        <View className="mb-1 mt-5 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Text accessibilityRole="header" className="font-heading text-lg text-ink">
              Friends
            </Text>
            <View className="rounded-full bg-bone px-2.5 py-0.5">
              <Text className="font-body-medium text-sm text-ink">{data.friendCount}</Text>
            </View>
          </View>
          {data.friendCount > 0 ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={
                "See all of " + firstName(data.profile.displayName) + "\u2019s friends"
              }
              onPress={() => router.push({ pathname: "/their-friends", params: { id: userId } })}
              className="min-h-[44px] justify-center px-1 active:opacity-70"
            >
              <Text className="font-body-semibold text-base text-primary">See all</Text>
            </Pressable>
          ) : null}
        </View>
        {data.friends.length === 0 ? (
          <StateCard>
            <Text className="text-center font-body text-base text-muted">No friends yet.</Text>
          </StateCard>
        ) : (
          <Card>
            {data.friends.map((person, index) => (
              <FriendRow
                key={person.id}
                person={person}
                isFirst={index === 0}
                onOpen={() => openPerson(person.id)}
              />
            ))}
          </Card>
        )}
        <View className="mt-8">
          <ProfileRecords key={userId} userId={userId} reloadKey={recordsKey} />
        </View>
      </View>
    );
  }

  return (
    <Screen
      title="Profile"
      onBack={() => goBackOr("/")}
      outOfDate={failed && data !== null}
      {...pull}
    >
      {(myId || isLoading) && state.kind === "loading" ? (
        <View className="mb-6 flex-row items-center gap-4">
          <View className="h-20 w-20 rounded-2xl bg-bone" />
          <View className="flex-1 gap-2">
            <View className="h-7 w-32 rounded-md bg-bone" />
            <View className="h-4 w-24 rounded-md bg-bone" />
          </View>
        </View>
      ) : null}

      {data ? (
        <View className="mb-6 gap-4">
          <View className="flex-row items-center gap-4">
            <Avatar name={data.profile.displayName} path={data.profile.avatarPath} size={80} />
            <View className="flex-1">
              <Text accessibilityRole="header" className="font-heading-extrabold text-xl text-ink">
                {data.profile.displayName}
              </Text>
              <View className="flex-row flex-wrap items-center gap-2">
                {data.profile.username ? (
                  <Text className="font-body text-base text-muted">@{data.profile.username}</Text>
                ) : null}
                {data.relationship === "friends" ? (
                  <View
                    accessible
                    accessibilityLabel="Friends"
                    className="flex-row items-center gap-1 rounded-full bg-success/10 px-2.5 py-1"
                  >
                    <Ionicons name="checkmark" size={14} color={colors.success} />
                    <Text className="font-body-medium text-sm text-success">Friends</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
          {data.profile.bio ? (
            <Text className="font-body text-base text-ink">{data.profile.bio}</Text>
          ) : null}
        </View>
      ) : null}

      {body}

      <ConfirmDialog
        visible={confirmingUnfriend}
        title={"Unfriend " + firstName(data ? data.profile.displayName : "") + "?"}
        message="You can send a new request later."
        confirmLabel="Unfriend"
        onCancel={() => setConfirmingUnfriend(false)}
        onConfirm={() => runAction("unfriend")}
        phase={busy === "unfriend" ? "working" : "ready"}
      />
    </Screen>
  );
}
