import { colors } from "@/theme/colors";

// The edge of a card, group or key that stands on the white page: one hairline, no shadow (the
// Scoreboard look, 26 Dec 2026). The name is kept from the shadow it replaced.
export const CARD_SHADOW = {
  borderWidth: 1,
  borderColor: colors.line,
  borderCurve: "continuous",
} as const;
