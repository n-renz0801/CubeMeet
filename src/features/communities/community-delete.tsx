import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";

import { deleteCommunity } from "./community-delete-api";

const DIALOG_MESSAGE = "This removes the community and all its members. This can\u2019t be undone.";

// After a delete the community is gone, so both the edit screen and the detail screen under it
// must go: back to the list (stack: list, detail, edit). Without a stack to leave, the person
// goes to the profile tab, like the other screens do.
function leaveAfterDelete() {
  if (router.canDismiss()) {
    router.dismiss(2);
  } else {
    router.replace("/profile");
  }
}

// The "Delete community" button at the bottom of the Edit screen (picture p3e-04): a full-width
// pale red button with a trash icon, set apart from the groups above it. It opens the
// confirmation popup (approved 8 Dec 2026).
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
      {error ? (
        <View className="mb-3">
          <FormError message={error} />
        </View>
      ) : null}
      <Button
        label="Delete community"
        variant="danger"
        icon="trash-outline"
        large
        onPress={() => {
          setError(null);
          setDialogOpen(true);
        }}
      />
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
