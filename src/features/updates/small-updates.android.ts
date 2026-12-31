import { usePathname } from "expo-router";
import * as Updates from "expo-updates";
import { useEffect, useRef } from "react";
import { AppState, TextInput } from "react-native";

import { useNewVersion } from "./new-version";
import { isTab } from "./tabs";

const HOUR = 60 * 60_000;
// Someone who was away this long starts the app anew without noticing.
const AWAY = 30 * 60_000;

// Changes that need no new file. The app looks for them at each start by itself (expo-updates), and here
// also when someone comes back. They load quietly and are there at the next start. As many people never
// close an app, it starts itself anew after a long time away, and only where nothing can be lost.
export function useSmallUpdates(): void {
  const path = usePathname();
  const { isUpdatePending } = Updates.useUpdates();
  const { open } = useNewVersion();
  const now = useRef({ waiting: false, calm: false });
  useEffect(() => {
    now.current = { waiting: isUpdatePending, calm: isTab(path) && !open };
  }, [isUpdatePending, path, open]);

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let looked = Date.now();
    let left: number | null = null;

    async function look() {
      looked = Date.now();
      try {
        const { isAvailable } = await Updates.checkForUpdateAsync();
        if (isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // No connection: the next time.
      }
    }

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") left = Date.now();
      if (state !== "active" || left === null) return;
      const away = Date.now() - left;
      left = null;
      const { waiting, calm } = now.current;
      const typing = TextInput.State.currentlyFocusedInput() !== null;
      if (waiting && calm && !typing && away >= AWAY) {
        Updates.reloadAsync().catch(() => {});
      } else if (!waiting && Date.now() - looked >= HOUR) void look();
    });
    return () => subscription.remove();
  }, []);
}
