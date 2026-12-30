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
    // No sizes of Tailwind's own: text takes a `type-*` class of src/theme/type.js.
    fontSize: {},
    // The corners by role: record marks, solve times, chips, tiles (also fields and menus), cards, large
    // cards (also sheets and dialogs).
    borderRadius: {
      full: "9999px",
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
        // Only for letters drawn in a picture (the initials of a person). Everything else takes a
        // `type-*` class. The name must match the key registered with useFonts in src/app/_layout.tsx.
        "heading-extrabold": ["RedHatDisplay_800ExtraBold"],
      },
    },
  },
  plugins: [plugin(({ addComponents }) => addComponents(typeStyles))],
};
