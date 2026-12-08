import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

import {
  DETAIL_FAILED_MESSAGE,
  loadCommunityDetail,
  type CommunityDetail,
} from "./community-detail-api";
import { CommunityForm } from "./community-form";

// Tailwind gray-200, for the loading skeleton (same value as the other community screens).
const GRAY_200 = "#E5E7EB";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "not_owner" }
  | { status: "ready"; detail: CommunityDetail };

// Loads the community, checks that the person owns it, then shows the form with the current
// values filled in. The database checks ownership again when the person saves.
export function EditCommunity({ communityId, userId }: { communityId: string; userId: string }) {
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

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  if (state.status === "ready") {
    return <CommunityForm mode="edit" community={state.detail} />;
  }

  let body;
  if (state.status === "loading") {
    body = (
      <View accessible accessibilityLabel="Loading community" accessibilityLiveRegion="polite">
        <View className="h-[160px] rounded-[20px]" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-8 h-6 w-28 rounded-lg" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-12 rounded-lg" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-[112px] rounded-lg" style={{ backgroundColor: GRAY_200 }} />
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
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }}
    >
      <View className="w-full max-w-[600px] self-center">{body}</View>
    </ScrollView>
  );
}
