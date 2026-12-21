import { Text } from "react-native";

// One WCA event icon, drawn from the @cubing/icons font (MIT license, copy beside the font in
// assets/fonts). This is the ONLY file that knows where the icons come from, so the source can
// change later. The font is loaded in src/app/_layout.tsx under the name below. The codes come
// from the package's own CUBING_ICONS_CODEPOINTS (version 3.1.0).
export const EVENT_ICON_FONT = "CubingIcons";

// The official WCA events in the official order (the order the card shows them in).
export const WCA_EVENT_ORDER = [
  "333",
  "222",
  "444",
  "555",
  "666",
  "777",
  "333bf",
  "333fm",
  "333oh",
  "clock",
  "minx",
  "pyram",
  "skewb",
  "sq1",
  "fto",
  "444bf",
  "555bf",
  "333mbf",
] as const;

const GLYPHS: Record<string, string> = {
  "333": "\uf112",
  "222": "\uf111",
  "444": "\uf10f",
  "555": "\uf109",
  "666": "\uf105",
  "777": "\uf104",
  "333bf": "\uf101",
  "333fm": "\uf115",
  "333oh": "\uf10d",
  clock: "\uf10b",
  minx: "\uf108",
  pyram: "\uf10e",
  skewb: "\uf10a",
  sq1: "\uf114",
  fto: "\uf102",
  "444bf": "\uf103",
  "555bf": "\uf10c",
  "333mbf": "\uf107",
};

// Plain color string that mirrors the gray-700 token.
const DEFAULT_COLOR = "#374151";

// `name` is the spoken event name. `hidden` takes the icon out of the focus order (use it inside a
// button whose own label already names the events). A code the font does not have draws nothing.
export function EventIcon({
  code,
  size = 22,
  color = DEFAULT_COLOR,
  name,
  hidden = false,
}: {
  code: string;
  size?: number;
  color?: string;
  name?: string;
  hidden?: boolean;
}) {
  const glyph = GLYPHS[code];
  if (!glyph) return null;
  return (
    <Text
      accessibilityLabel={name}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}
      style={{
        width: size,
        height: size,
        fontFamily: EVENT_ICON_FONT,
        fontSize: size,
        lineHeight: size,
        color,
        textAlign: "center",
        includeFontPadding: false,
      }}
    >
      {glyph}
    </Text>
  );
}
