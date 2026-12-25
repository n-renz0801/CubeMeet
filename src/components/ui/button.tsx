import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { colors } from "@/theme/colors";

type Variant = "primary" | "secondary" | "tonal" | "danger";
type IconName = ComponentProps<typeof Ionicons>["name"];

type ButtonProps = {
  label: string;
  onPress: () => void;
  // primary: the ONE main action of a screen. secondary: outlined, used on the auth screens.
  // tonal: a pale blue fill, for quieter actions. danger: a pale red fill with red text, for
  // actions that remove something.
  variant?: Variant;
  // Shows a spinner instead of the label and ignores presses.
  loading?: boolean;
  // Dimmed and not pressable (for example a resend button during its cooldown).
  disabled?: boolean;
  // An icon left of the label, drawn in the label color.
  icon?: IconName;
  // 48 px minimum height for every variant, so buttons of different variants line up in a row.
  large?: boolean;
  // Fills the free width of a row.
  grow?: boolean;
  // Only when the label alone is unclear to a screen reader ("Add" beside a name).
  accessibilityLabel?: string;
};

const SHAPE: Record<Variant, string> = {
  primary: "bg-primary active:opacity-90",
  secondary: "border border-ink bg-card active:bg-ink/5",
  tonal: "bg-primary/10 active:bg-primary/20",
  danger: "bg-error/10 active:bg-error/20",
};

const LABEL: Record<Variant, string> = {
  primary: "text-on-primary",
  secondary: "text-ink",
  tonal: "text-primary",
  danger: "text-error",
};

const TINT: Record<Variant, string> = {
  primary: colors.onPrimary,
  secondary: colors.ink,
  tonal: colors.primary,
  danger: colors.error,
};

// The one button of the app: a pill, 48 px high for the main action and 44 px for the others.
export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  large = false,
  grow = false,
  accessibilityLabel = label,
}: ButtonProps) {
  const inactive = loading || disabled;
  const height = large || variant === "primary" ? "min-h-[48px]" : "min-h-[44px]";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ busy: loading, disabled: inactive }}
      onPress={inactive ? undefined : onPress}
      className={
        "items-center justify-center rounded-full px-4 " +
        height +
        " " +
        SHAPE[variant] +
        (grow ? " flex-1" : "") +
        (disabled ? " opacity-60" : "")
      }
    >
      {loading ? (
        <ActivityIndicator color={TINT[variant]} />
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          {icon ? <Ionicons name={icon} size={20} color={TINT[variant]} /> : null}
          <Text
            maxFontSizeMultiplier={1.4}
            className={"text-center font-body-medium text-base " + LABEL[variant]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
