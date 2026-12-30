import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";

const COPIED_MS = 2000;

// Copies a text. `copied` is true for a moment afterwards, so the button can show a check. `copy` says
// whether it worked.
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy(text: string): Promise<boolean> {
    try {
      await Clipboard.setStringAsync(text);
    } catch {
      AccessibilityInfo.announceForAccessibility("Couldn\u2019t copy");
      return false;
    }
    setCopied(true);
    AccessibilityInfo.announceForAccessibility("Copied");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
    return true;
  }

  return { copied, copy };
}
