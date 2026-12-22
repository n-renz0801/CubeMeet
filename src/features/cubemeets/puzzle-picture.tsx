import { View } from "react-native";
import { WebView } from "react-native-webview";

// The cubing.js names of the puzzles that are not cubes.
const PUZZLES: Record<string, string> = {
  pyram: "pyraminx",
  minx: "megaminx",
  skewb: "skewb",
  sq1: "square1",
  clock: "clock",
  fto: "fto",
};

// A 2D picture from cubing.js in a web view, loaded only when asked for.
export function PuzzlePicture({ event, scramble }: { event: string; scramble: string }) {
  const open = true;
  const puzzle = PUZZLES[event];
  if (!puzzle) return null;
  const html = `<meta name="viewport" content="width=device-width, initial-scale=1">
    <body style="margin:0;background:#ffffff">
    <script type="module">
      import { TwistyPlayer } from "https://cdn.cubing.net/v0/js/cubing/twisty";
      const player = new TwistyPlayer({
        puzzle: ${JSON.stringify(puzzle)},
        experimentalSetupAlg: ${JSON.stringify(scramble)},
        visualization: "2D",
        controlPanel: "none",
        background: "none",
      });
      player.style.width = "100%";
      player.style.height = "100vh";
      document.body.appendChild(player);
    </script></body>`;
  return (
    <View>
      {open ? (
        <View
          accessible
          accessibilityLabel="Picture of the scrambled puzzle"
          style={{ height: 200 }}
        >
          <WebView
            key={scramble}
            originWhitelist={["*"]}
            source={{ html, baseUrl: "https://cdn.cubing.net" }}
            scrollEnabled={false}
          />
        </View>
      ) : null}
    </View>
  );
}
