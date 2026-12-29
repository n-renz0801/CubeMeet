import { Pressable, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { colors } from "@/theme/colors";

type Kind = "main" | "soft" | "danger" | "glass" | "white";

const SHAPE: Record<Kind, string> = {
  main: "bg-primary active:bg-primary-pressed",
  soft: "bg-bone active:bg-line",
  danger: "bg-error-fill active:bg-error-fill-pressed",
  glass: "border border-on-primary/20 bg-on-primary/15 active:bg-on-primary/30",
  white: "bg-card active:bg-line",
};

const TINT: Record<Kind, string> = {
  main: colors.onPrimary,
  soft: colors.primary,
  danger: colors.error,
  glass: colors.onPrimary,
  white: colors.primary,
};

// A button that is only an icon, used where the picture is clear. 46 in a toolbar and on the stage, 44
// in a row, 56 beside a large button.
export function RoundButton({
  icon,
  label,
  onPress,
  kind = "soft",
  size = 46,
  open,
  disabled = false,
  loading = false,
}: {
  icon: IconName;
  // Spoken, because the button has no words.
  label: string;
  onPress: () => void;
  // main: the check that saves. soft: everything else on white. danger: removes something.
  // glass: on the stage. white: on a tint (the ends of a Stepper).
  kind?: Kind;
  size?: 44 | 46 | 56;
  // The menu of this button is open.
  open?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const inactive = disabled || loading;
  const glass = kind === "glass";
  const off = disabled && !loading;
  const tint = off ? (glass ? colors.tintLight : colors.off) : TINT[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: inactive, expanded: open }}
      disabled={inactive}
      onPress={onPress}
      style={{ width: size, height: size }}
      className={
        "items-center justify-center rounded-full " +
        (off && !glass ? "bg-tint" : open ? "bg-line" : SHAPE[kind]) +
        (off && glass ? " opacity-60" : "")
      }
    >
      {loading ? (
        <Spinner size={20} color={tint} />
      ) : (
        <Icon name={icon} size={size === 44 ? 21 : 22} color={tint} />
      )}
    </Pressable>
  );
}

// The same circle as a plain mark: this person is in.
export function RoundMark({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center rounded-full bg-primary"
    >
      <Icon name="check" size={21} color={colors.onPrimary} />
    </View>
  );
}
