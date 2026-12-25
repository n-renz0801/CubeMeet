import { useNavigation } from "expo-router";
import { usePreventRemove, type NavigationAction } from "expo-router/react-navigation";
import { useEffect, useRef, useState } from "react";

import { goBackOr } from "@/components/ui/screen";

// Stops every way out of a form while `active`: the back circle, Android Back and the iOS swipe.
// The form gets `onAttempt` instead and decides what to ask. `leave` opens the way again: with no
// argument it continues what was stopped, otherwise it runs the given navigation.
export function useLeaveGuard(active: boolean, onAttempt: () => void) {
  const navigation = useNavigation();
  const stopped = useRef<NavigationAction | null>(null);
  const [exit, setExit] = useState<{ go: (() => void) | null } | null>(null);

  usePreventRemove(active && exit === null, ({ data }) => {
    stopped.current = data.action;
    onAttempt();
  });

  // Runs after the guard above has been switched off.
  useEffect(() => {
    if (exit === null) return;
    if (exit.go) exit.go();
    else if (stopped.current) navigation.dispatch(stopped.current);
    else goBackOr("/");
  }, [exit, navigation]);

  return function leave(go?: () => void) {
    setExit({ go: go ?? null });
  };
}
