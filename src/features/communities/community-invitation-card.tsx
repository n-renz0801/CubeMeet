import { useState } from "react";
import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { formatNotificationTime } from "@/features/notifications/notification-time";

import type { CommunityInvitation } from "./community-detail-api";
import { respondToCommunityInvitation } from "./community-invitations-api";

type InvitationCardProps = {
  communityId: string;
  invitation: CommunityInvitation;
  // Called after Accept or Decline worked: the screen reloads. The card is keyed by the reload
  // count, so it is replaced (or removed) with the new state.
  onChanged: () => void;
};

// The card for a person who was invited: the inviter's picture, "<name> invited you to join", the
// time, then a primary Accept and a tonal Decline. It takes the place of the Join or Request
// button on the community page.
export function InvitationCard({ communityId, invitation, onChanged }: InvitationCardProps) {
  // Which button is running. It stays set after a success until the reload replaces this card.
  const [running, setRunning] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function answer(accept: boolean) {
    setError(null);
    setRunning(accept ? "accept" : "decline");
    const result = await respondToCommunityInvitation(communityId, accept);
    if (result.ok) {
      onChanged();
      return;
    }
    setRunning(null);
    setError(result.message);
  }

  const headline = `${invitation.inviterName} invited you to join`;
  const time = formatNotificationTime(invitation.createdAt);

  return (
    <View className="rounded-2xl bg-card p-4">
      <View
        accessible
        accessibilityLabel={time ? `${headline}, ${time}` : headline}
        className="flex-row items-center"
      >
        <Avatar name={invitation.inviterName} path={invitation.inviterAvatarPath} size={44} />
        <View className="ml-3 flex-1">
          <Text className="font-body-medium text-base leading-6 text-ink">{headline}</Text>
          {time ? (
            <Text className="mt-0.5 font-body text-sm leading-5 text-gray-600">{time}</Text>
          ) : null}
        </View>
      </View>
      {error ? (
        <View className="mt-4">
          <FormError message={error} />
        </View>
      ) : null}
      <View className="mt-4 flex-row gap-3">
        <View className="flex-1">
          <Button
            label="Accept"
            variant="primary"
            large
            loading={running === "accept"}
            disabled={running === "decline"}
            onPress={() => void answer(true)}
          />
        </View>
        <View className="flex-1">
          <Button
            label="Decline"
            variant="tonal"
            large
            loading={running === "decline"}
            disabled={running === "accept"}
            onPress={() => void answer(false)}
          />
        </View>
      </View>
    </View>
  );
}
