const plugin = require("tailwindcss/plugin");

const palette = require("./src/theme/palette.json");
const typeStyles = require("./src/theme/type");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    // The only colors there are: Tailwind's own grays and hues are switched off on purpose.
    colors: {
      transparent: "transparent",
      primary: palette.primary,
      "on-primary": palette.onPrimary,
      ink: palette.ink,
      card: palette.card,
      surface: palette.surface,
      muted: palette.muted,
      faint: palette.faint,
      line: palette.line,
      bone: palette.bone,
      navy: palette.navy,
      tint: palette.tint,
      error: palette.error,
      success: palette.success,
      warning: palette.warning,
      go: palette.go,
      "go-fill": palette.goFill,
      "go-row": palette.goRow,
      "error-fill": palette.errorFill,
      "error-fill-pressed": palette.errorFillPressed,
      "error-pressed": palette.errorPressed,
      "primary-pressed": palette.primaryPressed,
      accent: palette.accent,
      live: palette.live,
      picked: palette.picked,
      off: palette.off,
      neutral: palette.neutral,
      "on-stage": palette.tintLight,
    },
    // The six sizes of the older look. Rebuilt screens use the `type-*` classes of src/theme/type.js;
    // these go when the last old screen is rebuilt.
    fontSize: {
      xs: ["12px", { lineHeight: "16px" }],
      sm: ["14px", { lineHeight: "20px" }],
      base: ["16px", { lineHeight: "24px" }],
      lg: ["20px", { lineHeight: "26px" }],
      xl: ["28px", { lineHeight: "34px" }],
      "2xl": ["40px", { lineHeight: "46px" }],
    },
    // Corners of the older look: sm and md for marks, lg for fields and small buttons, 2xl for cards,
    // 3xl for sheets. They go when the last old screen is rebuilt; full stays.
    borderRadius: {
      none: "0px",
      sm: "4px",
      md: "6px",
      lg: "10px",
      "2xl": "16px",
      "3xl": "28px",
      full: "9999px",
      // Corners of the final design, by role: record marks, solve times, chips, tiles (also fields and
      // menus), cards, large cards (also sheets and dialogs).
      mark: "8px",
      solve: "11px",
      chip: "16px",
      tile: "18px",
      card: "24px",
      // The white sheet of a page, over the stage. A bottom sheet has the larger 34.
      page: "30px",
      "card-large": "34px",
    },
    extend: {
      fontFamily: {
        // One entry per weight: React Native cannot pick a weight from one family.
        // Names must match the keys registered with useFonts in src/app/_layout.tsx.
        // Red Hat Display for titles, times and buttons; Figtree for everything else. The lightest
        // weights drawn are 700 and 500, so heading-semibold and body-medium (names of the older look)
        // take the nearest one that keeps them apart from the text around them.
        heading: ["RedHatDisplay_700Bold"],
        "heading-semibold": ["RedHatDisplay_700Bold"],
        "heading-extrabold": ["RedHatDisplay_800ExtraBold"],
        "heading-black": ["RedHatDisplay_900Black"],
        body: ["Figtree_500Medium"],
        "body-medium": ["Figtree_600SemiBold"],
        "body-semibold": ["Figtree_600SemiBold"],
        "body-bold": ["Figtree_700Bold"],
        "body-extrabold": ["Figtree_800ExtraBold"],
      },
    },
  },
  plugins: [plugin(({ addComponents }) => addComponents(typeStyles))],
};
