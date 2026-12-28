import palette from "./palette.json";

// Every color of the app. The values live in palette.json, which tailwind.config.js reads too, so a
// class name and a plain string can never drift apart. Use a class where one works; use these for
// icons, spinners and inline styles. Never write a hex value in a screen.
//
// primary: what can be tapped. ink, muted, faint: text, from strong to quiet (muted 7.4 to 1, faint
// 4.6 to 1 on white). line: hairlines. bone: loading shapes. navy: text on a tint. tint: the pale blue
// behind a chosen or tappable thing (tintMid and tintLight only in generated pictures).
// error, success, warning: messages and penalties. go, goFill, goRow: ongoing, qualifying, accepted.
// draft, draftFill, infoFill, neutral: the other status chips. scrim: behind a sheet.
//
// Figma's names for the fills: quiet is tint, soft is bone, strong is line. In rebuilt parts:
// accent: the open round on the stage. live: live or waiting for you, never text on white. picked: the
// chosen tab, and a pressed second button. off: text and icon of a disabled button. ...Pressed: under a
// finger. stage...: the cobalt stage. tintLight: quiet text on it (class `on-stage`).
export const colors = palette;
