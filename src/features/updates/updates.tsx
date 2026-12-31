import { usePathname } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { tabPillTop } from "@/components/ui/tab-pill";
import { useComing, useOpened } from "@/features/home/coming-up";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

import {
  cancelDownload,
  closeNewVersion,
  download,
  install,
  lookForNewVersion,
  updatedSeen,
  useNewVersion,
} from "./new-version";
import { useSmallUpdates } from "./small-updates";
import { isTab } from "./tabs";
import type { Problem, Step } from "./versions";

// Home has come up, and stood still for a moment.
const REST = 1200;
const PILL_STAYS = 3500;

const PROBLEMS: Record<Problem, string> = {
  connection: "No connection. Check your internet.",
  space: "Not enough space on this phone.",
  other: "Something went wrong. Try again.",
};

function Bar({ share }: { share: number }) {
  const filled = useAnimatedStyle(() => ({
    width: withTiming(`${share * 100}%`, { duration: times.fade, easing: curves.fade }),
  }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Download"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
      className="h-2.5 overflow-hidden rounded-full bg-line"
    >
      <Animated.View style={[{ height: "100%", backgroundColor: colors.primary }, filled]} />
    </View>
  );
}

function NewVersionDialog() {
  const path = usePathname();
  const { open, step, share, problem, firstTime } = useNewVersion();
  const loading = step === "loading";

  const words: Record<Step, { title: string; message?: string; confirm?: string }> = {
    ask: {
      title: "A new version is ready",
      message: firstTime
        ? "Android will ask once if CubeMeet may install apps. Allow it."
        : "You stay logged in.",
      confirm: "Download",
    },
    loading: { title: `Downloading, ${Math.round(share * 100)}%` },
    ready: {
      title: "Ready to install",
      message: "CubeMeet closes while Android updates it. Then tap Open.",
      confirm: "Install",
    },
    failed: { title: "Download stopped", confirm: "Download" },
  };
  const { title, message, confirm } = words[step];

  return (
    <ConfirmDialog
      // It may be ready only after another page was opened. Then it waits until that is closed.
      visible={open && (isTab(path) || path === "/settings")}
      title={title}
      message={message}
      confirmLabel={confirm}
      cancelLabel={loading ? "Cancel" : "Later"}
      tone="primary"
      phase={step === "failed" ? "error" : "ready"}
      errorText={PROBLEMS[problem]}
      onConfirm={() => void (step === "ready" ? install() : download())}
      onCancel={loading ? cancelDownload : closeNewVersion}
      // A touch beside the dialog does not stop the download.
      onDismiss={loading ? () => {} : closeNewVersion}
    >
      {loading ? <Bar share={share} /> : null}
    </ConfirmDialog>
  );
}

// Once, at the first start of a new version.
function UpToDate() {
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    const timer = setTimeout(updatedSeen, PILL_STAYS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Animated.View
      entering={FadeInDown.duration(times.card.in)}
      exiting={FadeOutDown.duration(times.card.out)}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: tabPillTop(bottom) + 12,
        alignItems: "center",
        pointerEvents: "none",
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="min-h-[44px] flex-row items-center gap-2 rounded-full bg-card pl-3.5 pr-[18px]"
        style={{
          boxShadow: "0px 1px 2px rgba(10, 26, 92, 0.1), 0px 14px 34px rgba(10, 26, 92, 0.24)",
        }}
      >
        <Icon name="check" size={20} color={colors.success} />
        <Text className="type-body-small text-ink">CubeMeet is up to date</Text>
      </View>
    </Animated.View>
  );
}

// Over all pages: the question about a new version, and "up to date" after it.
export function AppUpdates() {
  useSmallUpdates();
  const path = usePathname();
  const opened = useOpened();
  const coming = useComing();
  const { updated } = useNewVersion();

  const home = opened && coming === null && path === "/";
  useEffect(() => {
    if (!home) return;
    const timer = setTimeout(() => void lookForNewVersion(), REST);
    return () => clearTimeout(timer);
  }, [home]);

  return (
    <>
      <NewVersionDialog />
      {updated && isTab(path) ? <UpToDate /> : null}
    </>
  );
}
