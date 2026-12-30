import { useState } from "react";

import { useUnreadNotifications } from "@/features/notifications/notifications-provider";
import { feel } from "@/lib/feel";

import { runFriendAction, type FriendAction } from "./people-api";

export type FriendActions = {
  busy: { id: string; action: FriendAction } | null;
  // Why the last one did not work.
  problem: string | null;
  run: (action: FriendAction, personId: string) => Promise<boolean>;
};

// Friend actions, one at a time. The button stays busy until `refresh` has read how things stand, so it
// changes under the finger only once. After a refusal the page is read again too: the usual reason is
// that it was out of date.
export function useFriendAction(refresh: () => Promise<unknown>): FriendActions {
  const [busy, setBusy] = useState<FriendActions["busy"]>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { refresh: refreshBell } = useUnreadNotifications();

  async function run(action: FriendAction, personId: string) {
    if (busy !== null) return false;
    setProblem(null);
    setBusy({ id: personId, action });
    const result = await runFriendAction(action, personId);
    if (result.ok) feel.done();
    else setProblem(result.message);
    refreshBell();
    await refresh();
    setBusy(null);
    return result.ok;
  }

  return { busy, problem, run };
}
