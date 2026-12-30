import { Text } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { ListRow } from "@/components/ui/list-row";
import { RoundMark } from "@/components/ui/round-button";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock } from "@/components/ui/state-block";
import { CommunitySquare } from "@/features/communities/community-square";

import type { CubemeetCommunity, OwnedCommunity } from "./cubemeets-api";

// The choice: null means no community (the default), otherwise one the person owns. Only the owner of
// a community may attach a Cubemeet to it (decisions section 9).
export type CommunityChoice = CubemeetCommunity | null;
export const DEFAULT_COMMUNITY: CommunityChoice = null;

// How loading the person's communities went.
export type CommunitiesState = "loading" | "ready" | "error";

// Where the Cubemeet belongs. A tap chooses and closes.
export function CommunitySheet({
  visible,
  chosen,
  communities,
  state,
  onRetry,
  onClose,
  onChoose,
}: {
  visible: boolean;
  chosen: CommunityChoice;
  // The communities the person owns, and how loading them went.
  communities: OwnedCommunity[];
  state: CommunitiesState;
  onRetry: () => void;
  onClose: () => void;
  onChoose: (choice: CommunityChoice) => void;
}) {
  const mark = <RoundMark label="Chosen" />;

  return (
    <Sheet visible={visible} title="Community" onClose={onClose}>
      {state === "loading" ? <LoadingRows label="Loading your communities" rows={2} /> : null}
      {state === "error" ? (
        <ErrorBlock title={"Couldn\u2019t load your communities"} onRetry={onRetry} />
      ) : null}
      {state === "ready" ? (
        <Arrive>
          {communities.map(({ id, name, isPrivate, memberCount }) => (
            <ListRow
              key={id}
              picture={<CommunitySquare name={name} />}
              title={name}
              detail={memberCount === 1 ? "1 member" : memberCount + " members"}
              arrow={false}
              right={chosen?.id === id ? mark : undefined}
              onPress={() => onChoose({ id, name, isPrivate })}
            />
          ))}
        </Arrive>
      ) : null}
      <ListRow
        icon="minus"
        title="No community"
        arrow={false}
        right={chosen === null ? mark : undefined}
        onPress={() => onChoose(null)}
        last
      />
      {state === "ready" && communities.length === 0 ? (
        <Text className="type-body-small pt-2 text-muted">Communities you own show up here.</Text>
      ) : null}
    </Sheet>
  );
}
