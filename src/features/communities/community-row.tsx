import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";
import { PrivateLabel } from "@/features/cubemeets/kind";

import {
  joinsAtOnce,
  membershipTypeOf,
  membersText,
  type CommunityListItem,
} from "./communities-api";
import { CommunitySquare } from "./community-square";

// What the community is to the person, which decides the right end of the row.
export type CommunityStanding = "owner" | "member" | "asked" | "invited" | "none";

// One community of a list. `onJoin` is the button of one they are not in.
export function CommunityRow({
  item,
  standing,
  joining,
  last,
  onOpen,
  onJoin,
}: {
  item: CommunityListItem;
  standing: CommunityStanding;
  joining: boolean;
  last: boolean;
  onOpen: () => void;
  onJoin: () => void;
}) {
  const word = standing === "owner" ? "Owner" : standing === "asked" ? "Asked" : undefined;
  const type = membershipTypeOf(item);
  const isPrivate = type === "private";
  const members = membersText(item.member_count);
  const action = standing === "invited" || joinsAtOnce(type) ? "Join" : "Ask to join";
  return (
    <View className="px-5">
      <ListRow
        picture={<CommunitySquare name={item.name} />}
        title={item.name}
        detail={isPrivate ? undefined : members}
        below={
          isPrivate ? (
            <View className="flex-row flex-wrap items-center gap-x-2.5">
              <PrivateLabel on="row" />
              <Text className="type-body-small text-muted">{members}</Text>
            </View>
          ) : undefined
        }
        accessibilityLabel={[item.name, isPrivate ? "private" : null, members, word]
          .filter(Boolean)
          .join(", ")}
        value={word}
        arrow={word === undefined}
        onPress={onOpen}
        right={
          standing === "none" || standing === "invited" ? (
            <Button
              label={action}
              variant="tonal"
              accessibilityLabel={action + ", " + item.name}
              loading={joining}
              onPress={onJoin}
            />
          ) : undefined
        }
        last={last}
      />
    </View>
  );
}
