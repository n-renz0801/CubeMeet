import { router, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

import {
  DETAIL_FAILED_MESSAGE,
  loadCommunityDetail,
  type CommunityDetail,
  type CommunityRelation,
} from "./community-detail-api";
import { memberCountLabel } from "./community-card";
import { BAND_HEIGHT, COVER_HEIGHT, CommunityCover, EMBLEM_SIZE } from "./community-cover";
import { CommunityPeople } from "./community-people";
import { MemberCircles } from "./member-circles";

// Tailwind gray-200 and gray-300, for the loading skeleton (same values as the list screen).
const GRAY_200 = "#E5E7EB";
const GRAY_300 = "#D1D5DB";

// Not wired yet: the membership actions are slice 3d.
const noop = () => undefined;

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "not_found" }
  | { status: "ready"; detail: CommunityDetail };

// One full-width button under the info. The label follows the person's state; the actions come
// later, so for now every button does nothing.
function buttonFor(
  relation: CommunityRelation,
  type: CommunityDetail["membershipType"],
): { label: string; variant: "primary" | "tonal" } {
  switch (relation) {
    case "owner":
      return { label: "Edit community", variant: "tonal" };
    case "member":
      return { label: "Leave community", variant: "tonal" };
    case "pending":
      return { label: "Cancel request", variant: "tonal" };
    default:
      return type === "open"
        ? { label: "Join community", variant: "primary" }
        : { label: "Request to join", variant: "primary" };
  }
}

type CommunityDetailViewProps = {
  communityId: string;
  userId: string;
};

export function CommunityDetailView({ communityId, userId }: CommunityDetailViewProps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadCommunityDetail(communityId, userId).then((result) => {
      if (cancelled) return;
      if (result.status === "ok") {
        setState({ status: "ready", detail: result.detail });
      } else {
        // A failed quiet reload keeps the card that is already on screen.
        setState((previous) =>
          result.status === "error" && previous.status === "ready"
            ? previous
            : { status: result.status },
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [communityId, userId, attempt]);

  // Coming back to this screen (for example after saving an edit) reloads quietly.
  const navigation = useNavigation();
  useEffect(() => navigation.addListener("focus", () => setAttempt((n) => n + 1)), [navigation]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  let body;
  if (state.status === "loading") {
    body = <DetailSkeleton />;
  } else if (state.status === "error") {
    body = (
      <View>
        <FormError message={DETAIL_FAILED_MESSAGE} />
        <View className="mt-4">
          <Button label="Try again" variant="tonal" onPress={retry} />
        </View>
      </View>
    );
  } else if (state.status === "not_found") {
    body = (
      <View className="items-center px-4 pt-10">
        <Text
          accessibilityRole="header"
          className="text-center font-heading-extrabold text-[22px] leading-7 text-ink"
        >
          Community not found
        </Text>
        <Text className="mt-2 max-w-[300px] text-center font-body text-base text-gray-600">
          It may have been deleted. Go back to the list to find another one.
        </Text>
      </View>
    );
  } else {
    body = (
      <View>
        <DetailCard detail={state.detail} />
        <CommunityPeople
          communityId={state.detail.id}
          ownerId={state.detail.ownerId}
          isOwner={state.detail.relation === "owner"}
          memberCount={state.detail.memberCount}
          reloadKey={attempt}
        />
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

function DetailCard({ detail }: { detail: CommunityDetail }) {
  const countLabel = memberCountLabel(detail.memberCount);
  const joinLabel = detail.membershipType === "open" ? "open to join" : "approval needed to join";
  const button = buttonFor(detail.relation, detail.membershipType);
  // Only the owner's Edit button does something yet; the other buttons are slice 3d.
  const onPress =
    detail.relation === "owner"
      ? () => router.push({ pathname: "/communities/edit/[id]", params: { id: detail.id } })
      : noop;

  return (
    <View className="overflow-hidden rounded-[20px] bg-card">
      {/* The cover is decoration; the pill's meaning is spoken with the member count below. */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <CommunityCover name={detail.name} membershipType={detail.membershipType} />
      </View>
      <View className="flex-row items-center px-4 pt-3">
        <View className="flex-1 pr-3">
          <Text
            accessibilityRole="header"
            className="font-heading-extrabold text-[22px] leading-[28px] text-ink"
          >
            {detail.name}
          </Text>
          <Text
            accessibilityLabel={`${countLabel}, ${joinLabel}`}
            className="mt-1 font-body text-sm text-gray-600"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {countLabel}
          </Text>
        </View>
        <MemberCircles
          names={detail.firstMembers}
          avatarPaths={detail.firstAvatars}
          total={detail.memberCount}
        />
      </View>
      {detail.description ? (
        <Text className="px-4 pt-4 font-body text-[15px] leading-[22px] text-ink">
          {detail.description}
        </Text>
      ) : null}
      <View className="px-4 pb-4 pt-4">
        <Button label={button.label} variant={button.variant} onPress={onPress} />
      </View>
    </View>
  );
}

// A gray card in the shape of the real one. It does not pulse (the list skeleton does); a static
// shape is enough for a single card.
function DetailSkeleton() {
  return (
    <View
      accessible
      accessibilityLabel="Loading community"
      className="overflow-hidden rounded-[20px] bg-card"
    >
      <View style={{ height: COVER_HEIGHT }}>
        <View style={{ height: BAND_HEIGHT, backgroundColor: GRAY_200 }} />
        <View
          className="absolute left-4 rounded-[20px] bg-card p-1"
          style={{ top: BAND_HEIGHT - EMBLEM_SIZE / 2, width: EMBLEM_SIZE, height: EMBLEM_SIZE }}
        >
          <View className="flex-1 rounded-2xl" style={{ backgroundColor: GRAY_300 }} />
        </View>
      </View>
      <View className="px-4 pb-4 pt-3">
        <View
          className="h-6 w-[220px] max-w-full rounded-lg"
          style={{ backgroundColor: GRAY_200 }}
        />
        <View className="mt-2 h-3 w-20 rounded-md" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-4 w-full rounded-md" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-2 h-4 w-2/3 rounded-md" style={{ backgroundColor: GRAY_200 }} />
        <View className="mt-4 h-11 w-full rounded-lg" style={{ backgroundColor: GRAY_200 }} />
      </View>
    </View>
  );
}
