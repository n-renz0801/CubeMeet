import pictureLibrary from "./picture-library.json";
import scrambleLibrary from "./scramble-library.json";

// The two small pages that run cubing.js in a web view. The library is part of the app
// (`scripts/build-cubing.mjs`), so neither page needs a connection.

// The address the pages pretend to have. Nothing is ever loaded from it.
export const PAGE_ADDRESS = "https://localhost/";

// Code placed inside a <script> element must not contain its closing tag.
function inline(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
}

// A value written as JavaScript that is safe inside a <script> element.
function literal(value: string): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

// Makes random-state scrambles and posts `{ list }`, or `{}` when that failed.
export function scramblePage(eventCode: string, count: number): string {
  return `<!doctype html>
<script>
  globalThis.cubingWorkerUrl = URL.createObjectURL(
    new Blob([${literal(scrambleLibrary.worker)}], { type: "text/javascript" })
  );
</script>
<script>${inline(scrambleLibrary.page)}</script>
<script>
  (async () => {
    const send = (data) => window.ReactNativeWebView.postMessage(JSON.stringify(data));
    try {
      const list = [];
      for (let i = 0; i < ${count}; i++) {
        const alg = await globalThis.cubing.randomScrambleForEvent(${literal(eventCode)});
        list.push(alg.toString().replace(/\\s+/g, " ").trim());
      }
      send({ list });
    } catch {
      send({});
    }
  })();
</script>`;
}

// Draws the 2D picture of a scrambled puzzle. `puzzle` is its cubing.js name.
export function picturePage(puzzle: string, scramble: string): string {
  return `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<body style="margin:0;background:transparent">
<script>${inline(pictureLibrary.page)}</script>
<script>
  const player = new globalThis.cubing.TwistyPlayer({
    puzzle: ${literal(puzzle)},
    experimentalSetupAlg: ${literal(scramble)},
    visualization: "2D",
    controlPanel: "none",
    background: "none",
  });
  player.style.width = "100%";
  player.style.height = "100vh";
  document.body.appendChild(player);
</script>
</body>`;
}
