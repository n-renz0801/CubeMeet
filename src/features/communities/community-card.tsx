import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { colors } from "@/theme/colors";

import { membershipTypeOf, type CommunityListItem } from "./communities-api";
import { CommunityEmblem } from "./community-emblem";
import { MemberCircles } from "./member-circles";

// "1 member", "128 members" (thousands get a comma).
export function memberCountLabel(count: number): string {
  return count.toLocaleString("en-US") + (count === 1 ? " member" : " members");
}

type CommunityCardProps = {
  community: CommunityListItem;
  joined?: boolean;
  onPress: () => void;
};

// One card of the Communities tab: emblem, name and member count, then the member pictures and how
// to join. The whole card is one button, so screen readers hear one sentence.
export function CommunityCard({ community, joined = false, onPress }: CommunityCardProps) {
  const open = membershipTypeOf(community) === "open";
  const countLabel = memberCountLabel(community.member_count);
  const status = joined ? "Joined" : open ? "Open" : "Approval";
  const spoken = joined ? "joined" : open ? "open to join" : "approval needed to join";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${community.name}, ${countLabel}, ${spoken}`}
      onPress={onPress}
      style={CARD_SHADOW}
      className="rounded-2xl bg-card p-[16px] active:opacity-90"
    >
      <View className="flex-row items-center gap-[12px]">
        <CommunityEmblem name={community.name} size={56} />
        <View className="flex-1">
          <Text numberOfLines={2} className="font-heading text-lg text-ink">
            {community.name}
          </Text>
          <Text
            className="mt-[2px] font-body text-sm text-muted"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {countLabel}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </View>
      <View className="mt-[12px] flex-row items-center justify-between border-t border-line pt-[12px]">
        <MemberCircles
          names={community.first_members}
          avatarPaths={community.first_member_avatars}
          total={community.member_count}
        />
        <View className="flex-row items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5">
          <Ionicons
            name={joined ? "checkmark-circle" : open ? "lock-open" : "lock-closed"}
            size={14}
            color={colors.navy}
          />
          <Text className="font-body-semibold text-sm text-ink">{status}</Text>
        </View>
      </View>
    </Pressable>
  );
}
