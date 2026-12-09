import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";

// Plain colors for the skeleton blocks and the two icon tiles (approved mockup, 9 Dec 2026).
const SKELETON = "#DDE1EA";
const EMPTY_TILE = "#EDE9FE";
const EMPTY_ICON = "#6D28D9";
const ERROR_TILE = "#FEE2E2";
const ERROR_ICON = "#B91C1C";

function Bar({ width, height }: { width: number | `${number}%`; height: number }) {
  return <View style={{ width, height, borderRadius: 6, backgroundColor: SKELETON }} />;
}

function SkeletonCard() {
  return (
    <View className="flex-row gap-3 rounded-[20px] bg-card p-3">
      <View style={{ width: 84, height: 84, borderRadius: 14, backgroundColor: SKELETON }} />
      <View className="flex-1 justify-center gap-2">
        <Bar width="75%" height={14} />
        <Bar width="50%" height={11} />
        <Bar width="60%" height={11} />
      </View>
    </View>
  );
}

// Loading: the Create card is drawn by the screen above this. A switch bar, a heading line and
// two card skeletons. Static on purpose (no animation): quiet and cheap.
export function CubemeetsLoading() {
  return (
    <View
      accessible
      accessibilityLabel="Loading your Cubemeets"
      accessibilityLiveRegion="polite"
      className="mt-6"
    >
      <View style={{ height: 52, borderRadius: 16, backgroundColor: SKELETON }} />
      <View className="mt-5">
        <Bar width="35%" height={16} />
      </View>
      <View className="mt-3 gap-3">
        <SkeletonCard />
        <SkeletonCard />
      </View>
    </View>
  );
}

function StateText({ title, line }: { title: string; line: string }) {
  return (
    <>
      <Text accessibilityRole="header" className="text-center font-heading text-xl text-ink">
        {title}
      </Text>
      <Text className="mt-1 text-center font-body text-base text-gray-600">{line}</Text>
    </>
  );
}

function Tile({ fill, children }: { fill: string; children: React.ReactNode }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-14 w-14 items-center justify-center self-center rounded-2xl"
      style={{ backgroundColor: fill }}
    >
      {children}
    </View>
  );
}

// Empty: no Cubemeets and no drafts. An invitation, not an apology.
export function CubemeetsEmpty() {
  return (
    <View className="mt-10 items-center px-4">
      <Tile fill={EMPTY_TILE}>
        <Ionicons name="calendar-outline" size={28} color={EMPTY_ICON} />
      </Tile>
      <View className="mt-3 items-center">
        <StateText
          title="Start your first Cubemeet"
          line="Cubemeets you create or help run show up here, with your drafts."
        />
      </View>
    </View>
  );
}

// Error: says what happened and what to do, and offers Try again.
export function CubemeetsError({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="mt-10 items-center px-4">
      <Tile fill={ERROR_TILE}>
        <Ionicons name="cloud-offline-outline" size={28} color={ERROR_ICON} />
      </Tile>
      <View className="mt-3 items-center">
        <StateText
          title="Couldn't load your Cubemeets"
          line="Check your connection and try again."
        />
      </View>
      <View className="mt-4 w-40">
        <Button label="Try again" variant="tonal" onPress={onRetry} />
      </View>
    </View>
  );
}
