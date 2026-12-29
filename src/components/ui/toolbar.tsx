import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoundButton } from "@/components/ui/round-button";

type ToolbarProps = {
  title?: string;
  // In the middle instead of a title: a search field.
  middle?: ReactNode;
  // The button at the left: the arrow of a pushed page, or the cross of something that closes.
  onBack?: () => void;
  onClose?: () => void;
  // At the left instead of a button: the logo on the tabs.
  left?: ReactNode;
  // At the right, never more than three actions.
  right?: ReactNode;
  // stage: white on cobalt, glass buttons.
  on?: "page" | "stage";
  // A bottom sheet has no status bar above it.
  inSheet?: boolean;
};

// The row at the top of every page and sheet: Back or Close, the title in the middle, actions.
export function Toolbar({
  title,
  middle,
  onBack,
  onClose,
  left,
  right,
  on = "page",
  inSheet = false,
}: ToolbarProps) {
  const insets = useSafeAreaInsets();
  const kind = on === "stage" ? "glass" : "soft";
  const button = onBack ? (
    <RoundButton icon="back" label="Back" kind={kind} onPress={onBack} />
  ) : onClose ? (
    <RoundButton icon="close" label="Close" kind={kind} onPress={onClose} />
  ) : null;

  return (
    <View
      className="w-full max-w-[640px] flex-row items-center gap-3 self-center px-5"
      style={{ paddingTop: inSheet ? 0 : Math.max(insets.top + 4, 16) }}
    >
      {left ?? button ?? (title ? <View className="w-[46px]" /> : null)}
      {title ? (
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          maxFontSizeMultiplier={1.3}
          className={
            "type-heading-section flex-1 text-center " +
            (on === "stage" ? "text-on-primary" : "text-ink")
          }
        >
          {title}
        </Text>
      ) : (
        <View className="min-h-[46px] flex-1 justify-center">{middle}</View>
      )}
      {/* As wide as the button at the left, so the title stays in the middle. */}
      {right ?? (title ? <View className="h-[46px] w-[46px]" /> : null)}
    </View>
  );
}
