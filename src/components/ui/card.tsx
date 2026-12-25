import type { ReactNode } from "react";
import { View } from "react-native";

import { CARD_SHADOW } from "./card-shadow";

// A group with 16 px corners and a hairline edge. Rows inside draw their own padding; pass `padded`
// for a card that holds plain content.
export function Card({ children, padded = false }: { children: ReactNode; padded?: boolean }) {
  return (
    <View
      style={CARD_SHADOW}
      className={"overflow-hidden rounded-2xl bg-card" + (padded ? " p-4" : "")}
    >
      {children}
    </View>
  );
}

// The class of a row's top divider: none on the first row of a card.
export function rowDivider(isFirst: boolean): string {
  return isFirst ? "" : " border-t border-ink/[0.08]";
}
