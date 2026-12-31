import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { usePressed } from "@/components/ui/use-pressed";
import { colors } from "@/theme/colors";
import { times } from "@/theme/motion";

type Variant = "primary" | "secondary" | "tonal" | "danger" | "danger-main" | "stage" | "glass";

type ButtonProps = {
  label: string;
  onPress: () => void;
  // primary: the ONE main action of a screen. secondary (same as tonal): the quieter one beside or
  // under it. danger: pale red, for a button that removes something. danger-main: red, the answer in the
  // question that comes after it. stage: white, on the cobalt stage. glass:
  // see-through, on the stage too, for the way out.
  variant?: Variant;
  // Shows a spinner instead of the label and ignores presses.
  loading?: boolean;
  // Quiet and not pressable (for example a resend button during its cooldown).
  disabled?: boolean;
  // An icon left of the label, drawn in the label color.
  icon?: IconName;
  // 56 high. A primary button is that by itself; buttons that stand beside it take `large`.
  large?: boolean;
  // 44 high, for a primary button inside a card or row.
  small?: boolean;
  // Fills the free width of a row.
  grow?: boolean;
  // Only when the label alone is unclear to a screen reader ("Add" beside a name).
  accessibilityLabel?: string;
};

const SHAPE: Record<Variant, string> = {
  primary: "bg-primary active:bg-primary-pressed",
  secondary: "bg-bone active:bg-line",
  tonal: "bg-bone active:bg-line",
  danger: "bg-error-fill active:bg-error-fill-pressed",
  "danger-main": "bg-error active:bg-error-pressed",
  stage: "bg-card active:bg-bone",
  glass: "border border-on-primary/20 bg-on-primary/15 active:bg-on-primary/30",
};

const TINT: Record<Variant, string> = {
  primary: colors.onPrimary,
  secondary: colors.primary,
  tonal: colors.primary,
  danger: colors.error,
  "danger-main": colors.onPrimary,
  stage: colors.primary,
  glass: colors.onPrimary,
};

const spinnerComes = FadeIn.duration(times.fade);

// The one button of the app: a pill, 56 high for the main action and 44 for the others. It gives way a
// little under the finger.
export function Button({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  large = false,
  small = false,
  grow = false,
  accessibilityLabel = label,
}: ButtonProps) {
  const pressed = usePressed();
  const inactive = loading || disabled;
  const off = disabled && !loading;
  const big = !small && (large || variant === "primary");
  const quiet = variant === "secondary" || variant === "tonal";

  let shape = SHAPE[variant];
  let tint = TINT[variant];
  if (off) {
    const onStage = variant === "stage" || variant === "glass";
    shape = onStage ? "bg-on-primary/15" : "bg-tint";
    tint = onStage ? colors.tintLight : colors.off;
  } else if (quiet && big) {
    // On its own it needs more weight than the small one.
    shape = "bg-line active:bg-picked";
  }

  return (
    <Animated.View style={[grow && { flex: 1 }, pressed.style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ busy: loading, disabled: inactive }}
        onPress={inactive ? undefined : onPress}
        {...(inactive ? null : pressed.touch)}
        // Only a button in a row stretches to the height of its neighbor. Alone on a page, Android would
        // stretch it over all the room that is left.
        className={
          "items-center justify-center rounded-full " +
          (grow ? "grow " : "") +
          (big ? "min-h-[56px] py-2 " : "min-h-[44px] py-1.5 ") +
          (grow ? "px-4 " : big ? "px-7 " : "px-[18px] ") +
          shape
        }
      >
        {/* The label keeps its place under the spinner, so the button keeps its width. */}
        <View
          className={
            "flex-row items-center justify-center self-stretch " + (big ? "gap-2.5" : "gap-2")
          }
          style={{ opacity: loading ? 0 : 1 }}
        >
          {icon ? <Icon name={icon} size={big ? 21 : 18} color={tint} /> : null}
          <Text
            maxFontSizeMultiplier={1.4}
            // Android measures these tight letters a hair too narrow and then drops the last word. So
            // a label without an icon also takes the whole width of the button.
            textBreakStrategy="simple"
            style={{ color: tint, paddingHorizontal: 2 }}
            className={
              "shrink text-center " +
              (icon ? "" : "grow ") +
              (big ? "type-button-large" : "type-button-small")
            }
          >
            {label}
          </Text>
        </View>
        {loading ? (
          <Animated.View
            entering={spinnerComes}
            style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}
          >
            <Spinner size={big ? 24 : 20} color={tint} />
          </Animated.View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
