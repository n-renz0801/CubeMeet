import { Ionicons } from "@expo/vector-icons";
import { Children, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

// Same values as the `ink` and `error` tokens in tailwind.config.js and Tailwind gray-600
// (Ionicons and ActivityIndicator need plain color strings).
const INK = "#151A24";
const ERROR = "#C62828";
const GRAY_600 = "#4B5563";

type IconName = ComponentProps<typeof Ionicons>["name"];

// A white group with rounded corners on the surface grey. Faint dividers sit between the
// rows, starting at the label so they line up with the text.
export function SettingsGroup({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);

  return (
    <View className="overflow-hidden rounded-2xl bg-card">
      {items.map((item, index) => (
        <View key={index}>
          {index > 0 ? <View className="ml-[64px] h-px bg-ink/[0.08]" /> : null}
          {item}
        </View>
      ))}
    </View>
  );
}

type SettingsRowProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  // The icon on the right. A chevron by default, null for none (for example Log out).
  trailing?: IconName | null;
  // danger: red label, for the one destructive row.
  tone?: "default" | "danger";
  // Shows a spinner on the right and ignores presses.
  loading?: boolean;
  // Only for a row that opens a section below it: announced as expanded or collapsed.
  expanded?: boolean;
};

export function SettingsRow({
  icon,
  label,
  onPress,
  trailing = "chevron-forward",
  tone = "default",
  loading = false,
  expanded,
}: SettingsRowProps) {
  const danger = tone === "danger";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, expanded }}
      onPress={loading ? undefined : onPress}
      className="min-h-[56px] flex-row items-center px-4 py-2 active:bg-ink/5"
    >
      {/* The icons only repeat the label, so screen readers skip them. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="h-9 w-9 items-center justify-center rounded-[10px] bg-ink/[0.06]"
      >
        <Ionicons name={icon} size={20} color={danger ? ERROR : INK} />
      </View>
      <Text
        className={
          danger
            ? "ml-3 flex-1 font-body-medium text-base text-error"
            : "ml-3 flex-1 font-body-medium text-base text-ink"
        }
      >
        {label}
      </Text>
      {loading ? (
        <ActivityIndicator color={danger ? ERROR : INK} />
      ) : trailing ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Ionicons name={trailing} size={20} color={GRAY_600} />
        </View>
      ) : null}
    </Pressable>
  );
}
