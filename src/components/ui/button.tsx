import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

// Same values as the `ink`, `on-primary`, `primary` and `error` tokens in tailwind.config.js
// (ActivityIndicator needs plain color strings).
const INK = "#151A24";
const ON_PRIMARY = "#FFFFFF";
const PRIMARY = "#2457F5";
const ERROR = "#C62828";

type Variant = "primary" | "secondary" | "tonal" | "danger";
type IconName = ComponentProps<typeof Ionicons>["name"];

type ButtonProps = {
  label: string;
  onPress: () => void;
  // primary: the one main action of a screen. secondary: outlined, used on the auth screens.
  // tonal: a light blue fill with no outline, for quiet actions inside the app.
  // danger: a light red fill with red text, for actions that remove something.
  variant?: Variant;
  loading?: boolean;
  // Dimmed and not pressable (for example a resend button during its cooldown).
  disabled?: boolean;
  // An icon left of the label, drawn in the label color.
  icon?: IconName;
  // 48 px minimum height for every variant, so buttons of different variants line up in a row.
  large?: boolean;
};

const SHAPE: Record<Variant, string> = {
  primary: "min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 active:opacity-90",
  secondary:
    "min-h-[44px] items-center justify-center rounded-lg border border-ink bg-card px-4 active:bg-ink/5",
  tonal:
    "min-h-[44px] items-center justify-center rounded-lg bg-primary/10 px-4 active:bg-primary/20",
  danger: "min-h-[44px] items-center justify-center rounded-lg bg-error/10 px-4 active:bg-error/20",
};

const LABEL: Record<Variant, string> = {
  primary: "font-body-medium text-base text-on-primary",
  secondary: "font-body-medium text-base text-ink",
  tonal: "font-body-medium text-base text-primary",
  danger: "font-body-medium text-base text-error",
};

const SPINNER: Record<Variant, string> = {
  primary: ON_PRIMARY,
  secondary: INK,
  tonal: PRIMARY,
  danger: ERROR,
};

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  large = false,
}: ButtonProps) {
  const inactive = loading || disabled;
  const shape = large ? SHAPE[variant].replace("min-h-[44px]", "min-h-[48px]") : SHAPE[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={inactive ? undefined : onPress}
      className={disabled ? shape + " opacity-60" : shape}
    >
      {loading ? (
        <ActivityIndicator color={SPINNER[variant]} />
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          {icon ? <Ionicons name={icon} size={20} color={SPINNER[variant]} /> : null}
          <Text className={LABEL[variant]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}
