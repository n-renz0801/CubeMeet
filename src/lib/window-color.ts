import { useEffect } from "react";
import { Platform } from "react-native";

// The screens that want another color than white, the newest last: one screen can come before the other
// one has gone.
const wanted: { color: string }[] = [];

function paint() {
  const color = wanted.at(-1)?.color ?? "";
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}

// The web page behind the app is white. A phone browser shows it in the strip under the gesture bar, so
// a screen with another color down there gives it that color while it is in view.
export function useWindowColor(color: string, inView: boolean): void {
  useEffect(() => {
    if (Platform.OS !== "web" || !inView) return;
    const wish = { color };
    wanted.push(wish);
    paint();
    return () => {
      wanted.splice(wanted.indexOf(wish), 1);
      paint();
    };
  }, [color, inView]);
}
