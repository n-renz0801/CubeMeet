import { Pressable, Text, View } from "react-native";

import { AnswerButtons } from "@/components/ui/answer-buttons";

import type { CommunityListItem } from "./communities-api";
import { CommunitySquare } from "./community-square";
import type { InvitedCommunity } from "./my-communities-api";

// The invitations that wait for an answer, on the stage. One opens the community, the cross and the check
// answer right away.
export function InvitationCards({
  invitations,
  busy,
  onOpen,
  onAnswer,
}: {
  invitations: InvitedCommunity[];
  busy: { id: string; kind: string } | null;
  onOpen: (id: string) => void;
  onAnswer: (community: CommunityListItem, accept: boolean) => void;
}) {
  return (
    <View className="mx-5 mb-6 overflow-hidden rounded-card border border-on-primary/20 bg-primary px-3.5 py-1.5">
      {invitations.map(({ community, inviterName }, index) => {
        const kind = busy?.id === community.id ? busy.kind : null;
        const line = inviterName + " invited you";
        return (
          <View
            key={community.id}
            className={
              "min-h-[72px] flex-row items-center gap-3" +
              (index === 0 ? "" : " border-t border-on-primary/20")
            }
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={community.name + ", " + line}
              onPress={() => onOpen(community.id)}
              className="min-h-[60px] flex-1 flex-row items-center gap-3.5 py-2 active:opacity-70"
            >
              <CommunitySquare name={community.name} on="stage" />
              <View className="flex-1 gap-0.5">
                <Text
                  numberOfLines={2}
                  maxFontSizeMultiplier={1.15}
                  className="type-body-name text-on-primary"
                >
                  {community.name}
                </Text>
                <Text numberOfLines={2} className="type-body-small text-on-stage">
                  {line}
                </Text>
              </View>
            </Pressable>
            <AnswerButtons
              on="stage"
              acceptLabel={"Join " + community.name}
              declineLabel={"Decline the invitation to " + community.name}
              busy={kind === "accept" || kind === "decline" ? kind : null}
              locked={busy !== null}
              onAccept={() => onAnswer(community, true)}
              onDecline={() => onAnswer(community, false)}
            />
          </View>
        );
      })}
    </View>
  );
}
