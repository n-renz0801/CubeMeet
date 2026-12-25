/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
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
      colors: {
        // Layer 1: primitive colors (raw values, never used directly in screens)
        "cube-blue": "#2457F5",
        "cube-ink": "#151A24",
        "cube-paper": "#F6F7F9",
        "cube-white": "#FFFFFF",
        "cube-green": "#17803D",
        "cube-orange": "#C2570C",
        "cube-red": "#C62828",

        // Layer 2: semantic colors (what screens and components use)
        primary: "#2457F5",
        "on-primary": "#FFFFFF",
        ink: "#151A24",
        surface: "#F6F7F9",
        card: "#FFFFFF",
        // Cube colors carry meaning only (status and penalties), never decoration
        "status-ongoing": "#17803D",
        "status-warning": "#C2570C",
        "penalty-plus2": "#C2570C",
        "penalty-dnf": "#C62828",
        // Form and validation errors. Same value as the DNF red, but its own token so it can change.
        error: "#C62828",
        // Positive feedback, for example a free username. Same value as the Ongoing green, but its own token so it can change.
        success: "#17803D",
      },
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
