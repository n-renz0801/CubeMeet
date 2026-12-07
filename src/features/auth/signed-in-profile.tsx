import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import {
  LOG_OUT_FAILED_MESSAGE,
  PROFILE_LOAD_FAILED_MESSAGE,
  fetchOwnProfile,
  logOutThisDevice,
  type OwnProfile,
} from "@/features/auth/profile-api";

// Tailwind gray-600, the same gray as the secondary text in the rest of the app.
const GRAY_600 = "#4B5563";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

export function SignedInProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  // Changing this number runs the load again (the "Try again" link).
  const [attempt, setAttempt] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logOutError, setLogOutError] = useState<string | null>(null);

  // State is only set in the promise callback, never directly in the effect body.
  useEffect(() => {
    let active = true;
    fetchOwnProfile(userId).then((profile) => {
      if (!active) return;
      setState(profile ? { kind: "ready", profile } : { kind: "error" });
    });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((value) => value + 1);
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

  return (
    <View className="flex-1 px-5 pt-8">
      <View className="w-full max-w-[420px] self-center">
        <View className="flex-row items-center gap-4">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-gray-100">
            <Ionicons name="person-outline" size={30} color={GRAY_600} />
          </View>

          {state.kind === "loading" ? (
            <View
              accessible
              accessibilityLabel="Loading your profile"
              accessibilityLiveRegion="polite"
              className="flex-1 gap-2"
            >
              <View className="h-5 w-40 rounded bg-gray-100" />
              <View className="h-4 w-28 rounded bg-gray-100" />
            </View>
          ) : null}

          {state.kind === "ready" ? (
            <View className="flex-1">
              <Text accessibilityRole="header" className="font-heading text-xl leading-6 text-ink">
                {state.profile.displayName}
              </Text>
              {state.profile.username ? (
                <Text className="mt-0.5 font-body text-sm text-gray-600">
                  @{state.profile.username}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {state.kind === "error" ? (
          <View className="mt-4">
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

        <View className="mt-8">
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
