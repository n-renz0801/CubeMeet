import Svg, { Path } from "react-native-svg";

import { type ArtPath, stateArt } from "@/components/ui/state-art-paths";
import { colors } from "@/theme/colors";

// first: nothing here yet. out: it did not load. search: nothing found, or not available.
export type StateArtName = keyof typeof stateArt;

// A cube with one piece in cobalt. It only repeats the words under it, so screen readers skip it.
export function StateArt({ name }: { name: StateArtName }) {
  const paths: readonly ArtPath[] = stateArt[name];
  return (
    <Svg width={104} height={104} viewBox="0 0 104 104">
      {paths.map((path, index) => (
        <Path
          key={index}
          d={path.d}
          fill={path.fill ? colors[path.fill] : "none"}
          stroke={path.stroke ? colors[path.stroke] : undefined}
          strokeWidth={path.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
