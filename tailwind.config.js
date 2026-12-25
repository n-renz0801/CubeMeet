const palette = require("./src/theme/palette.json");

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
    },
    // The whole type scale: six sizes, each with its line height. Nothing in between.
    fontSize: {
      xs: ["12px", { lineHeight: "16px" }],
      sm: ["14px", { lineHeight: "20px" }],
      base: ["16px", { lineHeight: "24px" }],
      lg: ["20px", { lineHeight: "26px" }],
      xl: ["28px", { lineHeight: "34px" }],
      "2xl": ["40px", { lineHeight: "46px" }],
    },
    // Corners by role: sm and md for marks, lg for fields and small buttons, 2xl for cards, 3xl for
    // sheets, full for pills and circles.
    borderRadius: {
      none: "0px",
      sm: "4px",
      md: "6px",
      lg: "10px",
      "2xl": "16px",
      "3xl": "28px",
      full: "9999px",
    },
    extend: {
      fontFamily: {
        // One entry per weight: React Native cannot pick a weight from one family.
        // Names must match the keys registered with useFonts in src/app/_layout.tsx.
        heading: ["BricolageGrotesque_700Bold"],
        "heading-semibold": ["BricolageGrotesque_600SemiBold"],
        "heading-extrabold": ["BricolageGrotesque_800ExtraBold"],
        body: ["InstrumentSans_400Regular"],
        "body-medium": ["InstrumentSans_500Medium"],
        "body-semibold": ["InstrumentSans_600SemiBold"],
        "body-bold": ["InstrumentSans_700Bold"],
      },
    },
  },
  plugins: [],
};
