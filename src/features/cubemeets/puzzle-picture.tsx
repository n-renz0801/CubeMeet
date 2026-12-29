import { View } from "react-native";
import { WebView } from "react-native-webview";

import { PAGE_ADDRESS, picturePage } from "./cubing/cubing-pages";

// The cubing.js names of the puzzles that are not cubes.
const PUZZLES: Record<string, string> = {
  pyram: "pyraminx",
  minx: "megaminx",
  skewb: "skewb",
  sq1: "square1",
  clock: "clock",
  fto: "fto",
};

// A 2D picture drawn by the app's own copy of cubing.js in a web view.
export function PuzzlePicture({ event, scramble }: { event: string; scramble: string }) {
  const puzzle = PUZZLES[event];
  if (!puzzle) return null;
  return (
    <View accessible accessibilityLabel="Picture of the scrambled puzzle" style={{ height: 200 }}>
      <WebView
        key={scramble}
        originWhitelist={["*"]}
        source={{ html: picturePage(puzzle, scramble), baseUrl: PAGE_ADDRESS }}
        scrollEnabled={false}
        // The card behind it shows through.
        style={{ backgroundColor: "transparent" }}
      />
    </View>
  );
}
