import { ActivityIndicator, Pressable, Text } from "react-native";

// Same values as the `ink`, `on-primary` and `primary` tokens in tailwind.config.js
// (ActivityIndicator needs plain color strings).
const INK = "#151A24";
const ON_PRIMARY = "#FFFFFF";
const PRIMARY = "#2457F5";

type Variant = "primary" | "secondary" | "tonal";

type ButtonProps = {
  label: string;
  onPress: () => void;
  // primary: the one main action of a screen. secondary: outlined, used on the auth screens.
  // tonal: a light blue fill with no outline, for quiet actions inside the app.
  variant?: Variant;
  loading?: boolean;
  // Dimmed and not pressable (for example a resend button during its cooldown).
  disabled?: boolean;
};

const SHAPE: Record<Variant, string> = {
  primary: "min-h-[48px] items-center justify-center rounded-lg bg-primary px-4 active:opacity-90",
  secondary:
    "min-h-[44px] items-center justify-center rounded-lg border border-ink bg-card px-4 active:bg-ink/5",
  tonal:
    "min-h-[44px] items-center justify-center rounded-lg bg-primary/10 px-4 active:bg-primary/20",
};

const LABEL: Record<Variant, string> = {
  primary: "font-body-medium text-base text-on-primary",
  secondary: "font-body-medium text-base text-ink",
  tonal: "font-body-medium text-base text-primary",
};

const SPINNER: Record<Variant, string> = {
  primary: ON_PRIMARY,
  secondary: INK,
  tonal: PRIMARY,
};

export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: ButtonProps) {
  const inactive = loading || disabled;
  const shape = SHAPE[variant];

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
        <Text className={LABEL[variant]}>{label}</Text>
      )}
    </Pressable>
  );
}
