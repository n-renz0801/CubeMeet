import { Pressable, Text, View } from "react-native";

import { membershipTypeOf, type CommunityListItem } from "./communities-api";
import { CommunityCover } from "./community-cover";
import { MemberCircles } from "./member-circles";

// "1 member", "128 members" (thousands get a comma).
export function memberCountLabel(count: number): string {
  return count.toLocaleString("en-US") + (count === 1 ? " member" : " members");
}

type CommunityCardProps = {
  community: CommunityListItem;
  onPress: () => void;
};

// One white card of the Communities list (20 px corners, no outline, no shadow). The whole card
// is one button, so screen readers hear one sentence instead of its parts.
export function CommunityCard({ community, onPress }: CommunityCardProps) {
  const type = membershipTypeOf(community);
  const countLabel = memberCountLabel(community.member_count);
  const joinLabel = type === "open" ? "open to join" : "approval needed to join";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${community.name}, ${countLabel}, ${joinLabel}`}
      onPress={onPress}
      className="overflow-hidden rounded-[20px] bg-card active:opacity-90"
    >
      <CommunityCover name={community.name} membershipType={type} />
      <View className="flex-row items-center px-4 pb-4 pt-3">
        <View className="flex-1 pr-3">
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="font-heading-extrabold text-[22px] leading-[28px] text-ink"
          >
            {community.name}
          </Text>
          <Text
            className="mt-1 font-body text-sm text-gray-600"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {countLabel}
          </Text>
        </View>
        <MemberCircles
          names={community.first_members}
          avatarPaths={community.first_member_avatars}
          total={community.member_count}
        />
      </View>
    </Pressable>
  );
}
