import { useEffect, useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { curves, times } from "@/theme/motion";

type Place = { x: number; width: number };

// The pill under the chosen part of a switch. It slides to the next one and takes its width. Give each
// part `onLayout={measure(key)}`, and `style` to an Animated.View that lies behind the parts.
export function useThumb(selected: string | null) {
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const place = selected === null ? undefined : places[selected];
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  // Until the pill has its first place, the chosen part shows the color itself.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!place) return;
    // The first time it is simply there.
    const duration = width.get() === 0 ? 0 : times.slide;
    x.set(withTiming(place.x, { duration, easing: curves.move }));
    width.set(withTiming(place.width, { duration, easing: curves.move }));
    const timer = setTimeout(() => setReady(true), 100);
    return () => clearTimeout(timer);
  }, [place, x, width]);

  const style = useAnimatedStyle(() => ({
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: width.get(),
    transform: [{ translateX: x.get() }],
  }));

  const measure = (key: string) => (event: LayoutChangeEvent) => {
    const { x: left, width: wide } = event.nativeEvent.layout;
    setPlaces((old) => ({ ...old, [key]: { x: left, width: wide } }));
  };

  return { place, ready, style, measure };
}
