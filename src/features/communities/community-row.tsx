import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ListRow } from "@/components/ui/list-row";

import { membershipTypeOf, membersText, type CommunityListItem } from "./communities-api";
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
  const action =
    standing === "invited" || membershipTypeOf(item) === "open" ? "Join" : "Ask to join";
  return (
    <View className="px-5">
      <ListRow
        picture={<CommunitySquare name={item.name} />}
        title={item.name}
        detail={membersText(item.member_count)}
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
