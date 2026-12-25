// Plain color strings for the places a class name can't reach: icons, spinners, gradients and
// inline styles. The first group mirrors tailwind.config.js: change both together.
export const colors = {
  primary: "#2457F5",
  onPrimary: "#FFFFFF",
  ink: "#151A24",
  surface: "#F6F7F9",
  error: "#C62828",
  success: "#17803D",
  warning: "#C2570C",

  // Navy, for text and icons on a pale blue fill.
  navy: "#1B3FB8",
  // Quiet text and icons (about 7.5 to 1 on white).
  muted: "#4B5563",
  // Unselected radio marks and placeholders (about 4.8 to 1 on white).
  faint: "#6B7280",
  // Hairlines around cards and between rows (ink at 10 percent).
  line: "rgba(21, 26, 36, 0.1)",
  // Loading placeholders.
  bone: "#E5E7EB",
  // The fill behind an error message.
  errorFill: "#FDECEC",
  // The dimmed area behind a sheet.
  scrim: "rgba(21, 26, 36, 0.5)",
} as const;
