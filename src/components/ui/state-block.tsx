import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { colors } from "@/theme/colors";

import { Button } from "./button";

// A short state on the page itself (empty, nothing found, a hint): centered, no card.
export function StateBlock({
  icon,
  title,
  line,
  children,
}: {
  icon?: ComponentProps<typeof Ionicons>["name"];
  title?: string;
  line?: string;
  children?: ReactNode;
}) {
  return (
    <View className="items-center px-6 py-8">
      {icon ? <Ionicons name={icon} size={28} color={colors.muted} /> : null}
      {title ? (
        <Text className="mt-2 text-center font-heading text-lg text-ink">{title}</Text>
      ) : null}
      {line ? (
        <Text className={(title ? "mt-1" : "mt-2") + " text-center font-body text-base text-muted"}>
          {line}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

// A search that found nothing, worded the same everywhere.
export function NoMatches({ children }: { children?: ReactNode }) {
  return (
    <StateBlock icon="search" title="No matches" line="Check the spelling or try a shorter name.">
      {children}
    </StateBlock>
  );
}

// Something could not load. The reason, and one way to try again.
export function ErrorBlock({
  onRetry,
  title = "Couldn\u2019t load",
  line = "Check your connection and try again.",
}: {
  onRetry: () => void;
  title?: string;
  line?: string;
}) {
  return (
    <View accessibilityRole="alert" className="items-center px-6 py-8">
      <Ionicons name="cloud-offline" size={28} color={colors.error} />
      <Text className="mt-2 text-center font-heading text-lg text-ink">{title}</Text>
      <Text className="mt-1 text-center font-body text-base text-muted">{line}</Text>
      <View className="mt-4 min-w-[160px]">
        <Button label="Try again" variant="tonal" onPress={onRetry} />
      </View>
    </View>
  );
}

// A spinner with a spoken label.
export function LoadingBlock({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      className="items-center px-6 py-8"
    >
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
