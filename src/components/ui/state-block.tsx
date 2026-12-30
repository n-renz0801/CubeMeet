import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { AnyIconName } from "@/components/ui/any-icon";
import { Button } from "@/components/ui/button";
import type { IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { StateArt, type StateArtName } from "@/components/ui/state-art";
import { colors } from "@/theme/colors";

// Screens that are not rebuilt yet name an icon. These mean "nothing found" or "not for you"; every
// other icon stands for an empty list.
const SEARCH_ICONS: AnyIconName[] = ["search", "text", "alert-circle", "lock-closed", "person"];

type StateBlockProps = {
  // The drawing. Without it only the words show (a small empty part of a page).
  art?: StateArtName;
  // Only on screens that are not rebuilt yet: picks the drawing.
  icon?: AnyIconName;
  title?: string;
  line?: string;
  // The one thing to do about it.
  action?: { label: string; onPress: () => void; icon?: IconName };
  children?: ReactNode;
};

// What a page or list says when it has nothing to show: centered, no card.
export function StateBlock({ art, icon, title, line, action, children }: StateBlockProps) {
  const drawing = art ?? (icon ? (SEARCH_ICONS.includes(icon) ? "search" : "first") : undefined);

  return (
    <View className={"items-center " + (drawing ? "py-9" : "py-6")}>
      {drawing ? (
        <View className="mb-4">
          <StateArt name={drawing} />
        </View>
      ) : null}
      {title ? (
        <Text accessibilityRole="header" className="type-heading-section text-center text-ink">
          {title}
        </Text>
      ) : null}
      {line ? (
        <Text className={"type-body-regular text-center text-muted" + (title ? " mt-1" : "")}>
          {line}
        </Text>
      ) : null}
      {action ? (
        <View className="mt-6">
          <Button label={action.label} icon={action.icon} onPress={action.onPress} />
        </View>
      ) : null}
      {children}
    </View>
  );
}

// A search that found nothing, worded the same everywhere.
export function NoMatches({ children }: { children?: ReactNode }) {
  return (
    <StateBlock art="search" title="No matches" line="Check the spelling or try a shorter name.">
      {children}
    </StateBlock>
  );
}

// Something could not load. The reason, and one way to try again.
export function ErrorBlock({
  onRetry,
  title = "No connection",
  line = "Check your internet, then try again.",
}: {
  onRetry: () => void;
  title?: string;
  line?: string;
}) {
  return (
    <View accessibilityRole="alert">
      <StateBlock
        art="out"
        title={title}
        line={line}
        action={{ label: "Try again", onPress: onRetry }}
      />
    </View>
  );
}

// A page that was deleted, or that this person may not see. It never says which of the two.
export function NotAvailable({
  onBack,
  backLabel = "Back to Cubemeets",
}: {
  onBack: () => void;
  backLabel?: string;
}) {
  return (
    <StateBlock
      art="search"
      title="Not available"
      line="It was deleted, or it is not open to you."
      action={{ label: backLabel, onPress: onBack }}
    />
  );
}

// A spinner with a spoken label, for a small part of a page. A page or list shows LoadingRows.
export function LoadingBlock({ label }: { label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      className="items-center px-6 py-8"
    >
      <Spinner color={colors.primary} />
    </View>
  );
}
