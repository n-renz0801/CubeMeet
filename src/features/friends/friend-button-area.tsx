import { View } from "react-native";

import { Button } from "@/components/ui/button";

import type { FriendAction, Relationship } from "./people-api";

type FriendButtonAreaProps = {
  relationship: Relationship;
  // The action that is running right now (its button shows a spinner, the others are dimmed).
  busy: FriendAction | null;
  onAction: (action: FriendAction) => void;
};

// The button area of another person's profile (picture p4-04): Add friend, Cancel request,
// Accept and Decline side by side, or Unfriend. All buttons are 48 px tall so the row lines up.
export function FriendButtonArea({ relationship, busy, onAction }: FriendButtonAreaProps) {
  const idle = busy === null;

  if (relationship === "request_received") {
    return (
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button
            large
            icon="checkmark"
            label="Accept"
            onPress={() => onAction("accept")}
            loading={busy === "accept"}
            disabled={!idle && busy !== "accept"}
          />
        </View>
        <View className="flex-1">
          <Button
            large
            variant="tonal"
            icon="close"
            label="Decline"
            onPress={() => onAction("decline")}
            loading={busy === "decline"}
            disabled={!idle && busy !== "decline"}
          />
        </View>
      </View>
    );
  }

  if (relationship === "request_sent") {
    return (
      <Button
        large
        variant="tonal"
        icon="time-outline"
        label="Cancel request"
        onPress={() => onAction("cancel")}
        loading={busy === "cancel"}
        disabled={!idle && busy !== "cancel"}
      />
    );
  }

  if (relationship === "friends") {
    return (
      <Button
        large
        variant="danger"
        icon="person-remove-outline"
        label="Unfriend"
        onPress={() => onAction("unfriend")}
        loading={busy === "unfriend"}
        disabled={!idle && busy !== "unfriend"}
      />
    );
  }

  return (
    <Button
      large
      icon="person-add-outline"
      label="Add friend"
      onPress={() => onAction("send")}
      loading={busy === "send"}
      disabled={!idle && busy !== "send"}
    />
  );
}
