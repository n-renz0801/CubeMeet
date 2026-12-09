// The card shadow of CubeMeet (owner rule, 9 Dec 2026, session 48). Every NEW card, group and row
// card uses this one value: a tight, faint blurred drop shadow in the header navy, no outline.
// It uses `boxShadow` (React Native 0.76 and newer), which blurs on Android too, unlike
// `elevation`. `borderCurve` only affects iOS. Older screens keep their own values until the
// owner asks for a retrofit.
export const CARD_SHADOW = {
  boxShadow: "0px 2px 5px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;
