import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { useSession } from "@/features/auth/auth-provider";
import { PROFILE_LOAD_FAILED_MESSAGE } from "@/features/auth/profile-api";
import { useUnreadNotifications } from "@/features/notifications/notifications-provider";

import { ProfileRecords } from "@/features/records/profile-records";

import { FriendButtonArea } from "./friend-button-area";
import {
  fetchPerson,
  runFriendAction,
  type FriendAction,
  type FriendPreview,
  type PersonData,
} from "./people-api";

// Navy at 30 percent with white text (about 6:1), the same fill as Clear all on the Notifications
// screen. White at 20 percent would fall below 4.5:1 on the lighter part of the gradient.
const CHIP_FILL = "rgba(11,31,102,0.30)";
const DIVIDER = "rgba(21,26,36,0.08)";
const CHEVRON = "rgba(21,26,36,0.55)";

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; data: PersonData }
  | { kind: "not_found" }
  | { kind: "error" };

function StateCard({ children }: { children: ReactNode }) {
  return <View className="items-center rounded-[20px] bg-card px-6 py-8">{children}</View>;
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
      style={isFirst ? undefined : { borderTopWidth: 1, borderTopColor: DIVIDER }}
    >
      <Avatar name={person.displayName} path={person.avatarPath} size={44} />
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-[17px] text-ink">
          {person.displayName}
        </Text>
        {person.username ? (
          <Text numberOfLines={1} className="font-body text-sm text-gray-600">
            @{person.username}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={CHEVRON} />
    </Pressable>
  );
}

// Another person's profile (approved picture p4-04, slice 4c). The signed-in person sees their
// friend button and the person's three newest friends. "See all" waits for the Friends screen
// (slice 4d). Opening your own profile here sends you to the Profile tab.
export function OtherProfileScreen({ userId }: { userId: string }) {
  const { session } = useSession();
  const myId = session?.user.id ?? null;
  const isSelf = myId !== null && myId === userId;
  const { refresh } = useUnreadNotifications();

  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [reloadTick, setReloadTick] = useState(0);
  const [busy, setBusy] = useState<FriendAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmingUnfriend, setConfirmingUnfriend] = useState(false);

  // The header is blue behind the status bar, so its icons turn white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  useEffect(() => {
    if (isSelf) router.replace("/profile");
  }, [isSelf]);

  // Loads when the screen opens, after every friend action and after a tap on Try again. A reload
  // that fails keeps what is already on screen.
  useEffect(() => {
    if (!myId || isSelf) return;
    let cancelled = false;
    fetchPerson(myId, userId).then((result) => {
      if (cancelled) return;
      setState((current) => {
        if (result.kind === "ok") return { kind: "ready", data: result.data };
        if (result.kind === "not_found") return { kind: "not_found" };
        return current.kind === "ready" ? current : { kind: "error" };
      });
    });
    return () => {
      cancelled = true;
    };
  }, [myId, userId, isSelf, reloadTick]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  function retry() {
    setState({ kind: "loading" });
    setReloadTick((tick) => tick + 1);
  }

  async function runAction(action: FriendAction) {
    setActionError(null);
    setBusy(action);
    const result = await runFriendAction(action, userId);
    setBusy(null);
    setConfirmingUnfriend(false);
    if (!result.ok) setActionError(result.message);
    setReloadTick((tick) => tick + 1);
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
  if (!myId) {
    body = (
      <StateCard>
        <Text className="text-center font-body text-base text-gray-600">
          Log in to see profiles.
        </Text>
      </StateCard>
    );
  } else if (state.kind === "not_found") {
    body = (
      <StateCard>
        <Text className="text-center font-body text-base text-gray-600">
          This person isn&apos;t available.
        </Text>
      </StateCard>
    );
  } else if (state.kind === "error") {
    body = (
      <View>
        <FormError message={PROFILE_LOAD_FAILED_MESSAGE} />
        <Pressable
          accessibilityRole="link"
          onPress={retry}
          className="min-h-[44px] justify-center self-start"
        >
          <Text className="font-body-semibold text-sm text-primary underline">Try again</Text>
        </Pressable>
      </View>
    );
  } else if (data === null) {
    body = (
      <View
        accessible
        accessibilityLabel="Loading profile"
        accessibilityLiveRegion="polite"
        className="gap-3"
      >
        <View className="h-12 rounded-lg bg-gray-200" />
        <View className="h-[88px] rounded-[20px] bg-gray-200" />
      </View>
    );
  } else {
    body = (
      <View>
        <FriendButtonArea relationship={data.relationship} busy={busy} onAction={handleAction} />
        {actionError ? <FormError message={actionError} /> : null}

        <View className="mb-1 mt-5 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Text accessibilityRole="header" className="font-heading text-xl text-ink">
              Friends
            </Text>
            <View className="rounded-full bg-gray-200 px-2.5 py-0.5">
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
              className="min-h-[44px] justify-center px-1"
            >
              <Text className="font-body-semibold text-base text-primary">See all</Text>
            </Pressable>
          ) : null}
        </View>
        {data.friends.length === 0 ? (
          <StateCard>
            <Text className="text-center font-body text-base text-gray-600">No friends yet.</Text>
          </StateCard>
        ) : (
          <View className="overflow-hidden rounded-[20px] bg-card">
            {data.friends.map((person, index) => (
              <FriendRow
                key={person.id}
                person={person}
                isFirst={index === 0}
                onOpen={() => openPerson(person.id)}
              />
            ))}
          </View>
        )}
        <View className="mt-8">
          <ProfileRecords key={userId} userId={userId} />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <GradientHeader onBack={goBack} showBell={false}>
        {myId && state.kind === "loading" ? (
          <View accessible accessibilityLabel="Loading profile" className="mt-4">
            <View className="flex-row items-center gap-4">
              <View className="h-[72px] w-[72px] rounded-[21px] bg-white/20" />
              <View className="flex-1">
                <View className="h-7 w-32 rounded bg-white/20" />
                <View className="mt-2 h-4 w-24 rounded bg-white/20" />
              </View>
            </View>
          </View>
        ) : null}

        {data ? (
          <View className="mt-4">
            <View className="flex-row items-center gap-4">
              <Avatar
                name={data.profile.displayName}
                path={data.profile.avatarPath}
                size={72}
                outlined
              />
              <View className="flex-1">
                <Text
                  accessibilityRole="header"
                  className="font-heading text-[30px] leading-[36px] text-on-primary"
                >
                  {data.profile.displayName}
                </Text>
                <View className="flex-row flex-wrap items-center gap-2">
                  {data.profile.username ? (
                    <Text className="font-body text-base text-on-primary/90">
                      @{data.profile.username}
                    </Text>
                  ) : null}
                  {data.relationship === "friends" ? (
                    <View
                      accessible
                      accessibilityLabel="Friends"
                      className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                      style={{ backgroundColor: CHIP_FILL }}
                    >
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      <Text className="font-body-medium text-sm text-on-primary">Friends</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
            {data.profile.bio ? (
              <Text className="mt-4 font-body text-base leading-6 text-on-primary">
                {data.profile.bio}
              </Text>
            ) : null}
          </View>
        ) : null}
      </GradientHeader>

      <View
        className="grow rounded-t-[28px] bg-surface px-5 pb-8 pt-5"
        style={{ marginTop: -HEADER_OVERLAP }}
      >
        <View className="w-full max-w-[560px] self-center">{body}</View>
      </View>

      <ConfirmDialog
        visible={confirmingUnfriend}
        title={"Unfriend " + firstName(data ? data.profile.displayName : "") + "?"}
        message="You can send a new request later."
        confirmLabel="Unfriend"
        onCancel={() => setConfirmingUnfriend(false)}
        onConfirm={() => runAction("unfriend")}
        phase={busy === "unfriend" ? "working" : "ready"}
      />
    </ScrollView>
  );
}
