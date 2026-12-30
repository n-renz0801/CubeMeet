import { useState } from "react";
import { Text, type TextLayoutEvent, type TextProps } from "react-native";

// Whole class names, so Tailwind finds them.
const kinds = {
  stage: "type-title-stage",
  "stage-small": "type-title-stage-small",
  "home-small": "type-title-home-small",
  intro: "type-title-intro",
  "intro-small": "type-title-intro-small",
  "intro-lead": "type-title-intro-lead",
};

// Room for the part of "p" and "g" that hangs below the last line.
const ROOM = 14;
// The web cuts them too when there is a limit of lines, and never says how high the lines are. More room
// than this shows the top of the line that was left out.
const WEB_ROOM = "web:-mb-1 web:pb-1";

type TitleProps = Omit<TextProps, "onTextLayout" | "style"> & { kind: keyof typeof kinds };

// The large titles. Their lines are set so tight that letters like "p" and "g" hang below the last one,
// where Android cuts them off. Padding does not help, a taller box does: so the title is made a little
// higher than its lines, and a negative margin takes that back, so nothing around it moves.
// Give the space under it to the container (gap, padding), not to the title as mb-*.
export function Title({ kind, className = "", ...rest }: TitleProps) {
  const [linesHeight, setLinesHeight] = useState(0);

  function measure({ nativeEvent }: TextLayoutEvent) {
    setLinesHeight(nativeEvent.lines.reduce((sum, line) => sum + line.height, 0));
  }

  return (
    <Text
      accessibilityRole="header"
      {...rest}
      className={`${kinds[kind]} ${WEB_ROOM} ${className}`}
      onTextLayout={measure}
      style={linesHeight > 0 && { minHeight: linesHeight + ROOM, marginBottom: -ROOM }}
    />
  );
}
