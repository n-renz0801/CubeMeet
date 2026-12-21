import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { FormError } from "@/components/ui/form-error";
import { accountSwitchingAvailable, updateAccountProfile } from "@/features/auth/account-store";
import { AccountsSheet } from "@/features/auth/accounts-sheet";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import {
  PROFILE_LOAD_FAILED_MESSAGE,
  fetchOwnProfile,
  formatJoined,
  type OwnProfile,
} from "@/features/auth/profile-api";
import { ProfileTiles } from "@/features/auth/profile-tiles";
import {
  LIST_FAILED_MESSAGE,
  type CommunityListItem,
} from "@/features/communities/communities-api";
import { fetchMyCommunities } from "@/features/communities/my-communities-api";
import { MyCommunitiesGroup } from "@/features/communities/my-communities";
import { fetchFriendCounts, type FriendCounts } from "@/features/friends/friends-api";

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
      <GradientHeader title="Profile" showSettings>
        {state.kind === "loading" ? (
          <View
            accessible
            accessibilityLabel="Loading your profile"
            accessibilityLiveRegion="polite"
            className="mt-4"
          >
            <View className="flex-row items-center gap-4">
              <View className="h-[72px] w-[72px] rounded-[21px] bg-white/20" />
              <View className="flex-1">
                <View className="h-7 w-32 rounded bg-white/20" />
                <View className="mt-2 h-4 w-24 rounded bg-white/20" />
              </View>
            </View>
          </View>
        ) : null}

        {state.kind === "ready" ? (
          <View className="mt-4">
            <View className="flex-row items-center gap-4">
              <Avatar
                name={state.profile.displayName}
                path={state.profile.avatarPath}
                size={72}
                outlined
              />
              <View className="flex-1">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={state.profile.displayName + ", switch account"}
                  disabled={!accountSwitchingAvailable}
                  onPress={() => setAccountsOpen(true)}
                  className="min-h-[44px] flex-row items-center gap-1 self-start active:opacity-80"
                >
                  <Text
                    numberOfLines={2}
                    className="shrink font-heading text-[30px] leading-[36px] text-on-primary"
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
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                onPress={() => router.push("/edit-profile")}
                className="h-11 w-11 items-center justify-center rounded-full bg-white/20 active:bg-white/30"
              >
                <Ionicons name="pencil" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
            {state.profile.bio ? (
              <Text className="mt-4 font-body text-base leading-6 text-on-primary">
                {state.profile.bio}
              </Text>
            ) : null}
          </View>
        ) : null}
      </GradientHeader>

      <View
        className="grow rounded-t-[28px] bg-surface px-5 pb-8 pt-5"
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
              <ProfileTiles
                friends={counts ? counts.friends : null}
                incoming={counts ? counts.incoming : null}
                communities={communityCount}
                onOpenFriends={() => router.push("/friends")}
              />

              <Text accessibilityRole="header" className="mb-3 mt-7 font-heading text-xl text-ink">
                Your communities
              </Text>
              {communities.kind === "loading" ? (
                <View
                  accessible
                  accessibilityLabel="Loading your communities"
                  accessibilityLiveRegion="polite"
                  className="h-[88px] rounded-[20px] bg-gray-200"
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
