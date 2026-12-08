import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";

import { deleteCommunity } from "./community-delete-api";

// Same value as the `error` token in tailwind.config.js (Ionicons needs a plain color string).
const ERROR = "#C62828";

// The same sentence is the section hint and the line in the confirmation dialog.
const DELETE_WARNING = "Removes the community and all its members. This can\u2019t be undone.";
const DIALOG_MESSAGE = "This removes the community and all its members. This can\u2019t be undone.";

// After a delete the community is gone, so both the edit form and the detail screen under it
// must go: back to the list (stack: list, detail, edit). Without a stack to leave, the person
// goes to the profile tab, like the other screens do.
function leaveAfterDelete() {
  if (router.canDismiss()) {
    router.dismiss(2);
  } else {
    router.replace("/profile");
  }
}

// The red "Delete community" section at the bottom of the edit form (approved picture 4b):
// a faint divider, a heading, one muted line and a full-width red tonal button with a trash
// icon. The button opens the confirmation popup (approved 8 Dec 2026).
export function DeleteCommunity({ communityId }: { communityId: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmDelete() {
    if (deleting) return;
    setError(null);
    setDeleting(true);
    const result = await deleteCommunity(communityId);
    if (result.ok) {
      // The spinner stays on until the screen is gone.
      leaveAfterDelete();
      return;
    }
    setDeleting(false);
    setDialogOpen(false);
    setError(result.message);
  }

  return (
    <View className="mt-8">
      <View className="h-px bg-ink/[0.08]" />
      <Text
        accessibilityRole="header"
        className="mt-8 font-heading-extrabold text-[22px] leading-7 text-ink"
      >
        Delete community
      </Text>
      <Text className="mt-1 font-body text-sm text-gray-600">{DELETE_WARNING}</Text>
      {error ? (
        <View className="mt-4">
          <FormError message={error} />
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete community"
        onPress={() => {
          setError(null);
          setDialogOpen(true);
        }}
        className="mt-4 min-h-[48px] flex-row items-center justify-center gap-2 rounded-lg bg-error/10 px-4 active:bg-error/20"
      >
        <Ionicons name="trash-outline" size={20} color={ERROR} />
        <Text className="font-body-medium text-base text-error">Delete community</Text>
      </Pressable>
      <ConfirmDialog
        visible={dialogOpen}
        title="Delete this community?"
        message={DIALOG_MESSAGE}
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setDialogOpen(false)}
        onConfirm={() => void confirmDelete()}
      />
    </View>
  );
}
