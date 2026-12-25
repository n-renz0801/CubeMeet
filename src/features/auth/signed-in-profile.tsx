import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { updateAccountProfile } from "@/features/auth/account-store";
import {
  PROFILE_LOAD_FAILED_MESSAGE,
  fetchOwnProfile,
  formatJoined,
  type OwnProfile,
} from "@/features/auth/profile-api";
import { fetchFriendCounts, type FriendCounts } from "@/features/friends/friends-api";
import { ProfileRecords } from "@/features/records/profile-records";
import { colors } from "@/theme/colors";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

export function SignedInProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [counts, setCounts] = useState<FriendCounts | null>(null);

  // Loads the profile and the friend counts. Used when the tab comes into focus
  // and by the "Try again" link. `isActive` lets the focus effect ignore an answer that arrives
  // after the screen lost focus. State is only set in promise callbacks. If a refresh fails, what
  // is already on screen stays.
  const load = useCallback(
    (isActive: () => boolean) => {
      fetchOwnProfile(userId).then((profile) => {
        if (!isActive()) return;
        // Keeps the name and picture in the Accounts sheet current.
        if (profile) updateAccountProfile(userId, profile).catch(() => {});
        setState((current) => {
          if (profile) return { kind: "ready", profile };
          return current.kind === "ready" ? current : { kind: "error" };
        });
      });
      fetchFriendCounts(userId).then((result) => {
        if (!isActive()) return;
        setCounts((current) => result ?? current);
      });
    },
    [userId],
  );

  // Runs when the tab comes into focus, so a saved change on the Edit profile screen and new
  // friend requests show up as soon as the person comes back. The status bar icons turn white on
  // the blue header while this tab is focused and go back to dark when it is not.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setStatusBarStyle("light");
      load(() => active);
      return () => {
        active = false;
        setStatusBarStyle("dark");
      };
    }, [load]),
  );

  function retry() {
    setState({ kind: "loading" });
    load(() => true);
  }

  const joined = state.kind === "ready" ? formatJoined(state.profile.createdAt) : null;

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <GradientHeader title="Profile" large showSettings>
        {state.kind === "loading" ? (
          <View
            accessible
            accessibilityLabel="Loading your profile"
            accessibilityLiveRegion="polite"
            className="mt-4 items-center"
          >
            <View className="h-[88px] w-[88px] rounded-[26px] bg-white/20" />
            <View className="mt-4 h-7 w-40 rounded-[10px] bg-white/20" />
            <View className="mt-2 h-4 w-24 rounded-[10px] bg-white/20" />
          </View>
        ) : null}

        {state.kind === "ready" ? (
          <View className="mt-4 items-center">
            <Avatar
              name={state.profile.displayName}
              path={state.profile.avatarPath}
              size={88}
              outlined
            />
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              className="mt-3 text-center font-heading-extrabold text-[28px] leading-[34px] text-on-primary"
            >
              {state.profile.displayName}
            </Text>
            {state.profile.username ? (
              <Text className="font-body text-base text-on-primary/90">
                @{state.profile.username}
              </Text>
            ) : null}
            {state.profile.bio ? (
              <Text className="mt-3 text-center font-body text-base leading-6 text-on-primary">
                {state.profile.bio}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/edit-profile")}
              className="mt-4 min-h-[44px] flex-row items-center gap-2 rounded-full bg-white px-5 active:bg-white/90"
            >
              <Ionicons name="pencil" size={16} color={colors.primary} />
              <Text className="font-body-semibold text-base text-primary">Edit profile</Text>
            </Pressable>
          </View>
        ) : null}
      </GradientHeader>

      <View
        className="grow rounded-t-[28px] bg-surface px-5 pb-10 pt-6"
        style={{ marginTop: -HEADER_OVERLAP }}
      >
        <View className="w-full max-w-[560px] self-center">
          {state.kind === "error" ? (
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
          ) : (
            <View>
              <FriendsCard
                friends={counts ? counts.friends : null}
                incoming={counts ? counts.incoming : null}
                onPress={() => router.push("/friends")}
              />

              <View className="mt-8">
                <ProfileRecords userId={userId} />
              </View>

              {joined ? (
                <Text className="mt-8 text-center font-body text-sm text-gray-600">{joined}</Text>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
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
      <View className="h-[44px] w-[44px] items-center justify-center rounded-[10px] bg-primary/10">
        <Ionicons name="people" size={22} color={colors.primary} />
      </View>
      <View className="flex-1">
        <Text className="font-body-semibold text-[17px] leading-6 text-ink">Friends</Text>
        <Text className="font-body text-sm text-gray-600">{count}</Text>
      </View>
      {incoming ? (
        <View className="rounded-full bg-primary px-3 py-1">
          <Text className="font-body-semibold text-sm text-on-primary">
            {incoming > 99 ? "99+" : incoming} new
          </Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={20} color="#4B5563" />
    </Pressable>
  );
}
