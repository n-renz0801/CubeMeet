import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

// The height it had the last time, so the badge can aim for the right place before it opens.
let lastHeight: number | null = null;

export function expectedKeyboard(screenHeight: number): number {
  if (Platform.OS === "web") return 0;
  return lastHeight ?? (screenHeight >= 740 ? Math.round(screenHeight * 0.38) : 262);
}

// The browser bars and the keyboard of a phone browser leave too little room for the badge, so there it
// does not open by itself. Once a tap has opened it, it stays from step to step.
export function keyboardOpensItself(): boolean {
  return Platform.OS !== "web" || !window.matchMedia("(pointer: coarse)").matches;
}

// How much of a view that fills the window is covered by the keyboard.
export function useKeyboard(screenHeight: number): number {
  // Where the keyboard starts, from the top of the window.
  const [edge, setEdge] = useState<number | null>(null);

  useEffect(() => {
    if (Platform.OS === "web") {
      // The page keeps its size when a phone browser opens its keyboard, only the seen part shrinks.
      const seen = window.visualViewport;
      if (!seen) return;
      const update = () => {
        const covered = window.innerHeight - seen.height * seen.scale;
        setEdge(covered > 120 ? seen.height * seen.scale : null);
      };
      seen.addEventListener("resize", update);
      return () => seen.removeEventListener("resize", update);
    }
    const ios = Platform.OS === "ios";
    const shown = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (event) =>
      setEdge(event.endCoordinates.screenY),
    );
    const hidden = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () =>
      setEdge(null),
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const height = edge === null || screenHeight === 0 ? 0 : Math.max(0, screenHeight - edge);
  useEffect(() => {
    if (height > 120 && Platform.OS !== "web") lastHeight = height;
  }, [height]);
  return height;
}
