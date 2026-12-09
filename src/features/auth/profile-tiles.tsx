import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

// Same navy as the start of the header gradient. Contrast on the light blue tile is well above
// 4.5:1.
const NAVY = "#1B3FB8";

type ProfileTilesProps = {
  // null means "not loaded" (or failed): the tile shows a dash instead of a wrong number.
  friends: number | null;
  incoming: number | null;
  communities: number | null;
  // Opens the Friends screen when the Friends tile is tapped.
  onOpenFriends?: () => void;
};

function show(value: number | null): string {
  return value === null ? "\u2013" : value.toLocaleString("en-US");
}

// The two tiles under the header: Friends (filled blue, with an "n new" pill while requests wait)
// and Communities (tonal). The Friends tile opens the Friends screen; Communities is not a button yet.
export function ProfileTiles({ friends, incoming, communities, onOpenFriends }: ProfileTilesProps) {
  const friendsLabel =
    friends === null ? "Friends, not loaded" : `${friends} ${friends === 1 ? "friend" : "friends"}`;
  const requestsLabel = incoming
    ? `, ${incoming} new ${incoming === 1 ? "request" : "requests"}`
    : "";
  const communitiesLabel =
    communities === null
      ? "Communities, not loaded"
      : `${communities} ${communities === 1 ? "community" : "communities"}`;

  return (
    <View className="flex-row gap-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={friendsLabel + requestsLabel}
        accessibilityHint="Opens your friends"
        onPress={onOpenFriends}
        className="min-h-[117px] flex-1 justify-between rounded-[20px] bg-primary p-4 active:opacity-90"
      >
        <View className="flex-row items-center justify-between">
          <Ionicons name="people-outline" size={24} color="#FFFFFF" />
          {incoming ? (
            <View className="h-8 justify-center rounded-full bg-card px-3">
              <Text className="font-body-medium text-sm text-primary">
                {incoming > 99 ? "99+" : incoming} new
              </Text>
            </View>
          ) : null}
        </View>
        <View>
          <Text
            className="font-heading text-[36px] leading-[40px] text-on-primary"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {show(friends)}
          </Text>
          <Text className="font-body-medium text-base text-on-primary">Friends</Text>
        </View>
      </Pressable>

      <View
        accessible
        accessibilityLabel={communitiesLabel}
        className="min-h-[117px] flex-1 justify-between rounded-[20px] bg-primary/15 p-4"
      >
        <Ionicons name="people-circle-outline" size={24} color={NAVY} />
        <View>
          <Text
            className="font-heading text-[36px] leading-[40px]"
            style={{ color: NAVY, fontVariant: ["tabular-nums"] }}
          >
            {show(communities)}
          </Text>
          <Text className="font-body-medium text-base" style={{ color: NAVY }}>
            Communities
          </Text>
        </View>
      </View>
    </View>
  );
}
