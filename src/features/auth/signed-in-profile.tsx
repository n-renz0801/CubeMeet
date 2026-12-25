import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { Screen } from "@/components/ui/screen";
import { ErrorBlock } from "@/components/ui/state-block";
import { usePullRefresh } from "@/components/ui/use-pull-refresh";
import { updateAccountProfile } from "@/features/auth/account-store";
import { fetchOwnProfile, formatJoined, type OwnProfile } from "@/features/auth/profile-api";
import { fetchFriendCounts, type FriendCounts } from "@/features/friends/friends-api";
import { ProfileRecords } from "@/features/records/profile-records";
import { colors } from "@/theme/colors";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

export function SignedInProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [counts, setCounts] = useState<FriendCounts | null>(null);
  // The last read failed. What is on screen stays, marked as out of date.
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Loads the profile and the friend counts. Used when the tab comes into focus
  // and by pull to refresh and Try again. `isActive` lets the focus effect ignore an answer that arrives
  // after the screen lost focus. State is only set in promise callbacks. If a refresh fails, what
  // is already on screen stays.
  const load = useCallback(
    (isActive: () => boolean) => {
      const profileRead = fetchOwnProfile(userId).then((profile) => {
        if (!isActive()) return;
        setFailed(profile === null);
        // Keeps the name and picture in the Accounts sheet current.
        if (profile) updateAccountProfile(userId, profile).catch(() => {});
        setState((current) => {
          if (profile) return { kind: "ready", profile };
          return current.kind === "ready" ? current : { kind: "error" };
        });
      });
      const countsRead = fetchFriendCounts(userId).then((result) => {
        if (!isActive()) return;
        setCounts((current) => result ?? current);
      });
      return Promise.all([profileRead, countsRead]);
    },
    [userId],
  );

  // Runs when the tab comes into focus, so a saved change on the Edit profile screen and new
  // friend requests show up as soon as the person comes back.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  function retry() {
    setState({ kind: "loading" });
    void load(() => true);
  }

  const pull = usePullRefresh(() => {
    setReloadKey((n) => n + 1);
    return load(() => true);
  });

  const joined = state.kind === "ready" ? formatJoined(state.profile.createdAt) : null;

  return (
    <Screen
      title="Profile"
      large
      showSettings
      showBell
      outOfDate={failed && state.kind === "ready"}
      {...pull}
    >
      {state.kind === "loading" ? (
        <View
          accessible
          accessibilityLabel="Loading your profile"
          accessibilityLiveRegion="polite"
          className="mb-8 flex-row items-center gap-4"
        >
          <View className="h-20 w-20 rounded-2xl bg-bone" />
          <View className="flex-1 gap-2">
            <View className="h-7 w-40 rounded-md bg-bone" />
            <View className="h-4 w-24 rounded-md bg-bone" />
          </View>
        </View>
      ) : null}

      {state.kind === "ready" ? (
        <View className="mb-8 gap-4">
          <View className="flex-row items-center gap-4">
            <Avatar name={state.profile.displayName} path={state.profile.avatarPath} size={80} />
            <View className="flex-1">
              <Text
                accessibilityRole="header"
                numberOfLines={2}
                className="font-heading-extrabold text-xl text-ink"
              >
                {state.profile.displayName}
              </Text>
              {state.profile.username ? (
                <Text className="font-body text-base text-muted">@{state.profile.username}</Text>
              ) : null}
            </View>
          </View>
          {state.profile.bio ? (
            <Text className="font-body text-base text-ink">{state.profile.bio}</Text>
          ) : null}
          <Button
            label="Edit profile"
            icon="pencil"
            variant="tonal"
            onPress={() => router.push("/edit-profile")}
          />
        </View>
      ) : null}

      {state.kind === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load your profile"} onRetry={retry} />
      ) : (
        <View>
          <FriendsCard
            friends={counts ? counts.friends : null}
            incoming={counts ? counts.incoming : null}
            onPress={() => router.push("/friends")}
          />

          <View className="mt-8">
            <ProfileRecords userId={userId} reloadKey={reloadKey} />
          </View>

          {joined ? (
            <Text className="mt-8 text-center font-body text-sm text-muted">{joined}</Text>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

// One row that opens the Friends screen. null means not loaded: a dash, never a wrong number.
function FriendsCard({
  friends,
  incoming,
  onPress,
}: {
  friends: number | null;
  incoming: number | null;
  onPress: () => void;
}) {
  const count = friends === null ? "\u2013" : friends + (friends === 1 ? " friend" : " friends");
  const requests = incoming ? `, ${incoming} new ${incoming === 1 ? "request" : "requests"}` : "";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={(friends === null ? "Friends, not loaded" : count) + requests}
      accessibilityHint="Opens your friends"
      onPress={onPress}
      style={CARD_SHADOW}
      className="min-h-[72px] flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3 active:opacity-80"
    >
      <View className="h-[44px] w-[44px] items-center justify-center rounded-lg bg-primary/10">
        <Ionicons name="people" size={22} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="font-body-semibold text-base text-ink">Friends</Text>
        <Text className="font-body text-sm text-muted">{count}</Text>
      </View>
      {incoming ? (
        <View className="rounded-full bg-primary px-3 py-1">
          <Text className="font-body-semibold text-sm text-on-primary">
            {incoming > 99 ? "99+" : incoming} new
          </Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}
