import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { colors } from "@/theme/colors";

type CheckboxFieldProps = {
  // Spoken by screen readers for the box, for example "I agree to the Terms and the Privacy Policy".
  accessibilityLabel: string;
  checked: boolean;
  onToggle: () => void;
  // Label content. It can hold nested <Text onPress> links (for example Terms and Privacy).
  children: ReactNode;
  error?: string | null;
  disabled?: boolean;
};

// The row is at least 44 px tall. Tapping the box or the plain label text toggles it,
// and a nested link opens its own screen without toggling.
export function CheckboxField({
  accessibilityLabel,
  checked,
  onToggle,
  children,
  error,
  disabled = false,
}: CheckboxFieldProps) {
  const boxClass = checked
    ? "border-primary bg-primary"
    : error
      ? "border-2 border-error bg-card"
      : "border-faint bg-card";

  return (
    <View className={disabled ? "opacity-60" : ""}>
      <View className="min-h-[44px] flex-row items-start gap-3">
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled }}
          accessibilityLabel={accessibilityLabel}
          onPress={disabled ? undefined : onToggle}
          hitSlop={8}
          className="h-11 w-6 items-start justify-center active:opacity-70"
        >
          <View className={`h-6 w-6 items-center justify-center rounded-md border ${boxClass}`}>
            {checked ? <Ionicons name="checkmark" size={18} color={colors.onPrimary} /> : null}
          </View>
        </Pressable>
        <Text
          onPress={disabled ? undefined : onToggle}
          className="flex-1 pt-3 font-body text-sm leading-5 text-ink"
        >
          {children}
        </Text>
      </View>
      {error ? (
        <View className="flex-row items-start gap-1.5">
          <Ionicons
            name="alert-circle-outline"
            size={16}
            color={colors.error}
            style={{ marginTop: 2 }}
          />
          <Text className="flex-1 font-body text-sm text-error">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
