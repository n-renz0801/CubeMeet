import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Arrive, useCountAsLoading } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import type { IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { StateArt, type StateArtName } from "@/components/ui/state-art";
import { colors } from "@/theme/colors";

type StateBlockProps = {
  // The drawing. Without it only the words show (a small empty part of a page).
  art?: StateArtName;
  title?: string;
  line?: string;
  // The one thing to do about it.
  action?: { label: string; onPress: () => void; icon?: IconName };
  children?: ReactNode;
};

// What a page or list says when it has nothing to show: centered, no card.
export function StateBlock({ art, title, line, action, children }: StateBlockProps) {
  return (
    <Arrive>
      <View className={"items-center " + (art ? "py-9" : "py-6")}>
        {art ? (
          <View className="mb-4">
            <StateArt name={art} />
          </View>
        ) : null}
        {title ? (
          <Text
            accessibilityRole="header"
            className="type-heading-section self-stretch text-center text-ink"
          >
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
    </Arrive>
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
  useCountAsLoading();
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
