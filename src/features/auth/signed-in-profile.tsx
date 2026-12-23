import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { accountSwitchingAvailable, updateAccountProfile } from "@/features/auth/account-store";
import { AccountsSheet } from "@/features/auth/accounts-sheet";
import {
  PROFILE_LOAD_FAILED_MESSAGE,
  fetchOwnProfile,
  formatJoined,
  type OwnProfile,
} from "@/features/auth/profile-api";
import {
  LIST_FAILED_MESSAGE,
  type CommunityListItem,
} from "@/features/communities/communities-api";
import { fetchMyCommunities } from "@/features/communities/my-communities-api";
import { MyCommunitiesGroup } from "@/features/communities/my-communities";
import { fetchFriendCounts, type FriendCounts } from "@/features/friends/friends-api";
import { ProfileRecords } from "@/features/records/profile-records";

// Plain color string (Ionicons needs one). Same value as the `primary` token.
const PRIMARY = "#2457F5";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };
type CommunitiesState =
  { kind: "loading" } | { kind: "ready"; items: CommunityListItem[] } | { kind: "error" };

export function SignedInProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [counts, setCounts] = useState<FriendCounts | null>(null);
  const [communities, setCommunities] = useState<CommunitiesState>({ kind: "loading" });
  const [accountsOpen, setAccountsOpen] = useState(false);

  // Loads the profile, the friend counts and the communities. Used when the tab comes into focus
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
      fetchMyCommunities(userId).then((result) => {
        if (!isActive()) return;
        setCommunities((current) => {
          if (result.ok) return { kind: "ready", items: result.items };
          return current.kind === "ready" ? current : { kind: "error" };
        });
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
    setCommunities({ kind: "loading" });
    load(() => true);
  }

  const joined = state.kind === "ready" ? formatJoined(state.profile.createdAt) : null;
  const communityCount = communities.kind === "ready" ? communities.items.length : null;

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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={state.profile.displayName + ", switch account"}
              disabled={!accountSwitchingAvailable}
              onPress={() => setAccountsOpen(true)}
              className="mt-3 min-h-[44px] max-w-full flex-row items-center justify-center gap-1 active:opacity-80"
            >
              <Text
                numberOfLines={2}
                className="shrink text-center font-heading-extrabold text-[28px] leading-[34px] text-on-primary"
              >
                {state.profile.displayName}
              </Text>
              {accountSwitchingAvailable ? (
                <Ionicons name="chevron-down" size={22} color="#FFFFFF" />
              ) : null}
            </Pressable>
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
              <Ionicons name="pencil" size={16} color={PRIMARY} />
              <Text className="font-body-semibold text-base text-primary">Edit profile</Text>
            </Pressable>
          </View>
        ) : null}
      </GradientHeader>

      <View
        className="grow rounded-t-[28px] bg-surface px-5 pb-10 pt-6"
        style={{ marginTop: -HEADER_OVERLAP }}
      >
        <View className="w-full max-w-[420px] self-center">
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

              <View className="mb-3 mt-8 flex-row items-center gap-2 px-1">
                <Ionicons name="people-circle" size={20} color={PRIMARY} />
                <Text
                  accessibilityRole="header"
                  className="flex-1 font-heading-extrabold text-lg text-ink"
                >
                  Your communities
                </Text>
                {communityCount !== null ? (
                  <Text
                    accessibilityLabel={communityCount + " in total"}
                    className="font-body-semibold text-base text-gray-600"
                  >
                    {communityCount}
                  </Text>
                ) : null}
              </View>
              {communities.kind === "loading" ? (
                <View
                  accessible
                  accessibilityLabel="Loading your communities"
                  accessibilityLiveRegion="polite"
                  style={CARD_SHADOW}
                  className="h-[128px] rounded-2xl bg-card"
                />
              ) : null}
              {communities.kind === "ready" ? (
                <MyCommunitiesGroup items={communities.items} />
              ) : null}
              {communities.kind === "error" ? (
                <View>
                  <FormError message={LIST_FAILED_MESSAGE} />
                  <Pressable
                    accessibilityRole="link"
                    onPress={retry}
                    className="min-h-[44px] justify-center self-start"
                  >
                    <Text className="font-body-semibold text-sm text-primary underline">
                      Try again
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <ProfileRecords userId={userId} />

              {joined ? (
                <Text className="mt-8 text-center font-body text-sm text-gray-600">{joined}</Text>
              ) : null}
            </View>
          )}
        </View>
      </View>
      <AccountsSheet
        visible={accountsOpen}
        currentUserId={userId}
        onClose={() => setAccountsOpen(false)}
      />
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
        <Ionicons name="people" size={22} color={PRIMARY} />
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
