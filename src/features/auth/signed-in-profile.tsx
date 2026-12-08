import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import {
  LOG_OUT_FAILED_MESSAGE,
  PROFILE_LOAD_FAILED_MESSAGE,
  fetchOwnProfile,
  formatJoined,
  logOutThisDevice,
  type OwnProfile,
} from "@/features/auth/profile-api";

// Tailwind gray-600, the same gray as the secondary text in the rest of the app.
const GRAY_600 = "#4B5563";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

export function SignedInProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [loggingOut, setLoggingOut] = useState(false);
  const [logOutError, setLogOutError] = useState<string | null>(null);

  // Loads the profile. Used when the tab comes into focus and by the "Try again" link.
  // `isActive` lets the focus effect ignore an answer that arrives after the screen lost focus.
  // State is only set in the promise callback.
  const load = useCallback(
    (isActive: () => boolean) => {
      fetchOwnProfile(userId).then((profile) => {
        if (!isActive()) return;
        // If a refresh fails, keep the profile that is already on screen.
        setState((current) => {
          if (profile) return { kind: "ready", profile };
          return current.kind === "ready" ? current : { kind: "error" };
        });
      });
    },
    [userId],
  );

  // Runs when the tab comes into focus, so a saved change on the Edit profile screen shows up
  // as soon as the person comes back.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      load(() => active);
      return () => {
        active = false;
      };
    }, [load]),
  );

  function retry() {
    setState({ kind: "loading" });
    load(() => true);
  }

  async function logOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogOutError(null);
    const ok = await logOutThisDevice();
    // On success the session becomes null and this screen is replaced, so only a failure
    // needs to update anything here.
    if (!ok) {
      setLogOutError(LOG_OUT_FAILED_MESSAGE);
      setLoggingOut(false);
    }
  }

  const joined = state.kind === "ready" ? formatJoined(state.profile.createdAt) : null;

  return (
    <View className="flex-1 bg-surface px-5 pt-8">
      <View className="w-full max-w-[420px] self-center">
        {state.kind === "loading" ? (
          <View
            accessible
            accessibilityLabel="Loading your profile"
            accessibilityLiveRegion="polite"
          >
            <View className="h-24 w-24 rounded-[28px] bg-gray-200" />
            <View className="mt-5 h-8 w-40 rounded bg-gray-200" />
            <View className="mt-2 h-4 w-28 rounded bg-gray-200" />
          </View>
        ) : null}

        {state.kind === "ready" ? (
          <View>
            <Avatar name={state.profile.displayName} />
            <Text
              accessibilityRole="header"
              className="mt-5 font-heading text-[32px] leading-[38px] text-ink"
            >
              {state.profile.displayName}
            </Text>
            {state.profile.username ? (
              <Text className="mt-1 font-body text-base text-gray-600">
                @{state.profile.username}
              </Text>
            ) : null}
            {state.profile.bio ? (
              <Text className="mt-4 font-body text-base leading-6 text-ink">
                {state.profile.bio}
              </Text>
            ) : null}
            {joined ? (
              <View className="mt-3 flex-row items-center gap-1.5">
                <Ionicons name="calendar-outline" size={16} color={GRAY_600} />
                <Text className="font-body text-sm text-gray-600">{joined}</Text>
              </View>
            ) : null}
            <View className="mt-7">
              <Button
                label="Edit profile"
                variant="tonal"
                onPress={() => router.push("/edit-profile")}
              />
            </View>
          </View>
        ) : null}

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
        ) : null}

        {/* TEMPORARY: Log out moves into the Settings screen in the next slice (4b). */}
        <View className="mt-10">
          {logOutError ? (
            <View className="mb-3">
              <FormError message={logOutError} />
            </View>
          ) : null}
          <Button label="Log out" variant="secondary" onPress={logOut} loading={loggingOut} />
        </View>
      </View>
    </View>
  );
}
