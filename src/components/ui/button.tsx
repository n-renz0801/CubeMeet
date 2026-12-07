import { ActivityIndicator, Pressable, Text } from "react-native";

// Same values as the `ink` and `on-primary` tokens in tailwind.config.js
// (ActivityIndicator needs plain color strings).
const INK = "#151A24";
const ON_PRIMARY = "#FFFFFF";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  loading?: boolean;
  // Dimmed and not pressable (for example a resend button during its cooldown).
  disabled?: boolean;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: ButtonProps) {
  const isPrimary = variant === "primary";
  const inactive = loading || disabled;
  const shape = isPrimary
    ? "min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 active:opacity-90"
    : "min-h-[44px] items-center justify-center rounded-lg border border-ink bg-card px-4 active:bg-ink/5";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled }}
      onPress={inactive ? undefined : onPress}
      className={disabled ? shape + " opacity-60" : shape}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? ON_PRIMARY : INK} />
      ) : (
        <Text
          className={
            isPrimary
              ? "font-body-medium text-base text-on-primary"
              : "font-body-medium text-base text-ink"
          }
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
