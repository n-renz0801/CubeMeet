import { useState } from "react";

import { ConfirmDialog } from "./confirm-dialog";
import { useLeaveGuard } from "./use-leave-guard";

// The guard of a form with one Save button: leaving with unsaved changes asks first, and nothing
// leaves while a save is running. Put `dialog` in the screen, and leave after a save with
// `leave(() => ...)`, because the guard is still on at that moment.
export function useDiscardGuard({
  changed,
  busy,
  title = "Discard changes?",
  message = "Your changes are not saved yet.",
  confirmLabel = "Discard changes",
}: {
  changed: boolean;
  busy: boolean;
  title?: string;
  message?: string;
  confirmLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  const leave = useLeaveGuard(changed || busy, () => {
    if (!busy) setAsking(true);
  });

  const dialog = (
    <ConfirmDialog
      visible={asking}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
      cancelLabel="Keep editing"
      onCancel={() => setAsking(false)}
      onConfirm={() => {
        setAsking(false);
        leave();
      }}
    />
  );

  return { leave, dialog };
}
