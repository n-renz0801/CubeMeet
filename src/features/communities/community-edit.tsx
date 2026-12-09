import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";

import {
  DETAIL_FAILED_MESSAGE,
  loadCommunityDetail,
  type CommunityDetail,
} from "./community-detail-api";
import { EditCommunityForm } from "./community-edit-form";

// Tailwind gray-200, for the loading skeleton (same value as the other community screens).
const GRAY_200 = "#E5E7EB";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "not_owner" }
  | { status: "ready"; detail: CommunityDetail };

// The Edit community screen (slice 3e): gradient header with a back circle and the title, then
// the grey sheet. It loads the community, checks that the person owns it, and shows the grouped
// form with the current values filled in. The database checks ownership again when the person
// saves.
export function EditCommunity({ communityId, userId }: { communityId: string; userId: string }) {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadCommunityDetail(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status !== "ok") {
        setState({ status: result.status });
      } else if (result.detail.relation !== "owner") {
        setState({ status: "not_owner" });
      } else {
        setState({ status: "ready", detail: result.detail });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  // The header is blue behind the status bar, so its icons are white while this screen is shown.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: "/communities/[id]", params: { id: communityId } });
    }
  }

  let body;
  if (state.status === "ready") {
    body = <EditCommunityForm community={state.detail} />;
  } else if (state.status === "loading") {
    body = (
      <View accessible accessibilityLabel="Loading community" accessibilityLiveRegion="polite">
        <View className="h-6 w-28 rounded-lg" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-[200px] rounded-2xl" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-6 h-6 w-32 rounded-lg" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-[180px] rounded-2xl" style={{ backgroundColor: GRAY_200 }} />
      </View>
    );
  } else if (state.status === "error") {
    body = (
      <View>
        <FormError message={DETAIL_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  } else {
    const notFound = state.status === "not_found";
    body = (
      <View className="items-center px-4 pt-10">
        <Text
          accessibilityRole="header"
          className="text-center font-heading-extrabold text-[22px] leading-7 text-ink"
        >
          {notFound ? "Community not found" : "Only the owner can edit"}
        </Text>
        <Text className="mt-2 max-w-[300px] text-center font-body text-base text-gray-600">
          {notFound
            ? "It may have been deleted. Go back to the list to find another one."
            : "You can see this community, but only its owner can change it."}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <GradientHeader title="Edit community" onBack={goBack} showBell={false} />
      <ScrollView
        className="flex-1 bg-surface"
        style={{
          marginTop: -HEADER_OVERLAP,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          overflow: "hidden",
        }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View className="w-full max-w-[420px] self-center px-4 pt-5">{body}</View>
      </ScrollView>
    </View>
  );
}
