import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";

import type { CommunityListItem } from "./communities-api";
import { memberCountLabel } from "./community-card";
import { CommunityEmblem } from "./community-emblem";

// Tailwind gray-600, the same gray as the secondary text in the rest of the app.
const GRAY_600 = "#4B5563";

// The "Your communities" card on the Profile tab: one row per community (emblem, name, member
// count, chevron) with an inset divider. Each row opens the community detail screen.
export function MyCommunitiesGroup({ items }: { items: CommunityListItem[] }) {
  if (items.length === 0) {
    return (
      <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
        <Text className="mb-4 text-center font-body text-base text-gray-600">
          You aren&apos;t in a community yet.
        </Text>
        <Button
          label="Browse communities"
          variant="tonal"
          onPress={() => router.push("/communities")}
        />
      </View>
    );
  }

  return (
    <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
      {items.map((item, index) => (
        <View key={item.id}>
          {index > 0 ? <View className="ml-[68px] h-px bg-ink/[0.08]" /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${memberCountLabel(item.member_count)}`}
            onPress={() => router.push({ pathname: "/communities/[id]", params: { id: item.id } })}
            className="min-h-[64px] flex-row items-center gap-3 px-4 py-3 active:bg-ink/5"
          >
            <CommunityEmblem name={item.name} size={40} />
            <View className="flex-1">
              <Text numberOfLines={1} className="font-body-semibold text-[17px] leading-6 text-ink">
                {item.name}
              </Text>
              <Text
                className="font-body text-sm text-gray-600"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {memberCountLabel(item.member_count)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={GRAY_600} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}
