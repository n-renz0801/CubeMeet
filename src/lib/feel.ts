import {
  AndroidHaptics,
  impactAsync,
  ImpactFeedbackStyle,
  notificationAsync,
  NotificationFeedbackType,
  performAndroidHapticsAsync,
  selectionAsync,
} from "expo-haptics";
import { Platform } from "react-native";

const nothing = () => {};

// Newer phones have a finer tap for this than older ones.
function onAndroid(type: AndroidHaptics, older: AndroidHaptics) {
  void performAndroidHapticsAsync(type)
    .catch(() => performAndroidHapticsAsync(older))
    .catch(nothing);
}

// What the hand feels: at most one small tap per touch, in the same moment as what is seen, and never
// for scrolling, typing or something that happens by itself. A phone with touch feedback turned off,
// or without a motor for it, stays quiet; so does the web.
export const feel = {
  // Something was chosen or turned: a tab, a switch, a step.
  tick() {
    if (Platform.OS === "android") {
      onAndroid(AndroidHaptics.Segment_Tick, AndroidHaptics.Clock_Tick);
    } else if (Platform.OS === "ios") void selectionAsync().catch(nothing);
  },
  // It worked, and that matters: joined, saved, removed.
  done() {
    if (Platform.OS === "android") {
      onAndroid(AndroidHaptics.Confirm, AndroidHaptics.Context_Click);
    } else if (Platform.OS === "ios") {
      void notificationAsync(NotificationFeedbackType.Success).catch(nothing);
    }
  },
  // It did not work.
  failed() {
    if (Platform.OS === "android") {
      onAndroid(AndroidHaptics.Reject, AndroidHaptics.Long_Press);
    } else if (Platform.OS === "ios") {
      void notificationAsync(NotificationFeedbackType.Error).catch(nothing);
    }
  },
  // The timer: ready to start, and stopped. Strong, because the hand covers the screen.
  hit() {
    if (Platform.OS !== "web") void impactAsync(ImpactFeedbackStyle.Heavy).catch(nothing);
  },
};
