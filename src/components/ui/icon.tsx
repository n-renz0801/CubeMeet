import { Platform } from "react-native";
import Svg, { Path } from "react-native-svg";

import { iconDrawings, type IconName } from "@/components/ui/icon-drawings";
import { colors } from "@/theme/colors";

export type { IconName };

type IconProps = {
  name: IconName;
  // Width and height. Without it the icon has the size it was drawn at: 28, and 24 for `down`.
  size?: number;
  color?: string;
};

// Out of the way of screen readers. On the web the drawing is a plain svg, which knows only the last one.
const HIDDEN =
  Platform.OS === "web"
    ? { "aria-hidden": true }
    : {
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants" as const,
      };

// The app's own solid icons. Decorative: the button or row around it carries the label for screen
// readers. Event icons are not here, they are the CubingIcons font.
export function Icon({ name, size, color = colors.ink }: IconProps) {
  const { box, paths }: { box: number; paths: { d: string; evenOdd?: true }[] } =
    iconDrawings[name];
  const side = size ?? box;
  return (
    <Svg
      width={side}
      height={side}
      // A long text beside it never makes it smaller.
      style={{ flexShrink: 0 }}
      viewBox={`0 0 ${box} ${box}`}
      {...HIDDEN}
    >
      {paths.map(({ d, evenOdd }) => (
        <Path
          key={d}
          d={d}
          fill={color}
          fillRule={evenOdd ? "evenodd" : "nonzero"}
          clipRule={evenOdd ? "evenodd" : "nonzero"}
        />
      ))}
    </Svg>
  );
}
