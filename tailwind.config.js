/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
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
