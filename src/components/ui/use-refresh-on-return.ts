import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

// Reads again when the person comes back to a screen, because something may have changed on the
// one they came from. The first focus is the normal first load, so it is skipped. Pass a stable
// function (useCallback).
export function useRefreshOnReturn(refresh: () => unknown) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      void refresh();
    }, [refresh]),
  );
}
