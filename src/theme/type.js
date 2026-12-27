// The text styles of the final design, one class each: "Heading/Section" in Figma is
// `type-heading-section` here. A class sets font, size, line height and letter spacing together, so
// never add font-*, text-<size>, leading-* or tracking-* next to it. Color stays its own class.
// A title-* style is used through the Title part, never on a plain Text: Android would cut "p" and "g".
// Read by tailwind.config.js. Values: [font, size, line height, letter spacing in percent].
const BOLD = "RedHatDisplay_700Bold";
const EXTRA = "RedHatDisplay_800ExtraBold";
const BLACK = "RedHatDisplay_900Black";
const TEXT = "Figtree_500Medium";
const TEXT_SEMI = "Figtree_600SemiBold";
const TEXT_BOLD = "Figtree_700Bold";
const TEXT_EXTRA = "Figtree_800ExtraBold";

const styles = {
  "title-stage": [BLACK, 41, 41, -3.5],
  "title-stage-small": [BLACK, 36, 36, -3.5],
  "title-home-small": [EXTRA, 26, 30, -2.5],
  "title-intro": [EXTRA, 32, 38, -2.5],
  "title-intro-small": [EXTRA, 28, 34, -2.5],
  "title-intro-lead": [TEXT_SEMI, 20, 26, -1],
  "brand-wordmark": [EXTRA, 20, 24, -2],

  "heading-dialog": [EXTRA, 24, 30, -2.5],
  "heading-section": [EXTRA, 22, 28, -2.5],
  "heading-group": [EXTRA, 17, 22, -1.5],

  "button-main": [EXTRA, 20, 24, -1],
  "button-large": [EXTRA, 17, 22, -1],
  "button-medium": [EXTRA, 16, 20, -1],
  "button-small": [EXTRA, 15, 20, -1],

  "body-name": [TEXT_BOLD, 17, 22, -1],
  "body-regular": [TEXT, 16, 23, 0],
  "body-strong": [TEXT_BOLD, 16, 23, 0],
  "body-input": [TEXT_SEMI, 16, 22, 0],
  "body-small": [TEXT, 15, 20, 0],
  "label-control": [TEXT_BOLD, 15, 20, 0],
  "label-caption": [TEXT_SEMI, 14, 18, 0],
  "label-mark": [TEXT_EXTRA, 11, 16, 1],

  "time-timer": [BLACK, 92, 100, -2],
  "time-record": [BLACK, 72, 78, -3.5],
  "time-entry": [EXTRA, 44, 44, -3.5],
  "time-mine": [EXTRA, 30, 36, -3.5],
  "time-result": [EXTRA, 20, 22, -3.5],
  "number-date": [BLACK, 30, 30, -3.5],
  "number-podium": [BLACK, 26, 30, -3.5],
  "number-rank": [EXTRA, 17, 22, -2],
  "number-solve": [TEXT_SEMI, 14, 18, -2],
  "number-solve-record": [TEXT_BOLD, 14, 18, -2],

  "scramble-short": [BOLD, 22, 34, 0],
  "scramble-long": [BOLD, 17, 27, 0],
};

// React Native takes letter spacing in points, not in percent of the size.
module.exports = Object.fromEntries(
  Object.entries(styles).map(([name, [fontFamily, size, line, spacing]]) => [
    ".type-" + name,
    {
      fontFamily,
      fontSize: size + "px",
      lineHeight: line + "px",
      letterSpacing: Number(((size * spacing) / 100).toFixed(3)) + "px",
    },
  ]),
);
