// Builds the copy of cubing.js that ships inside the app, so scrambles and puzzle pictures need no
// download. Run it only to move to another cubing.js version (change the numbers below):
//
//   node scripts/build-cubing.mjs
//
// It installs the exact versions in a temporary folder (nothing is added to package.json) and
// writes two files in src/features/cubemeets/cubing. cubing.js itself is not changed.
// Pass a folder that already holds both packages in node_modules to skip the install.
import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CUBING = "0.66.1";
const ESBUILD = "0.25.12";

const output = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/features/cubemeets/cubing",
);
const given = process.argv[2];
const work = given ? path.resolve(given) : mkdtempSync(path.join(tmpdir(), "cubing-"));

if (!given) {
  writeFileSync(path.join(work, "package.json"), '{"private":true}');
  execSync(`npm install --no-audit --no-fund cubing@${CUBING} esbuild@${ESBUILD}`, {
    cwd: work,
    stdio: "inherit",
  });
}

const library = path.join(work, "node_modules/cubing");
const version = JSON.parse(readFileSync(path.join(library, "package.json"), "utf8")).version;
if (version !== CUBING) throw new Error(`Expected cubing ${CUBING}, found ${version}.`);
const { build, stop } = createRequire(path.join(work, "package.json"))("esbuild");

// Swaps whole modules of the library while bundling.
function swap(name, filter, contents) {
  return {
    name,
    setup(builder) {
      builder.onLoad({ filter }, () => ({ contents, loader: "js" }));
    },
  };
}

async function bundle(contents, plugins = []) {
  const result = await build({
    stdin: { contents, resolveDir: work },
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: ["chrome87", "safari15"],
    legalComments: "inline",
    logOverride: { "empty-import-meta": "silent" },
    plugins,
  });
  return result.outputFiles[0].text;
}

const about = {
  about: `cubing.js ${CUBING}, built by scripts/build-cubing.mjs. Do not edit. See NOTICE.md.`,
};
function save(name, content) {
  const text = JSON.stringify({ ...about, ...content }, null, 2) + "\n";
  writeFileSync(path.join(output, name), text);
  console.log(name, Math.round(text.length / 1024) + " KB");
}

// 1. Scrambles. The search runs in a worker; the page starts it from the text in `worker` and puts
// its address in `cubingWorkerUrl`.
save("scramble-library.json", {
  page: await bundle(
    'import { randomScrambleForEvent } from "cubing/scramble"; globalThis.cubing = { randomScrambleForEvent };',
    [
      swap(
        "worker-address",
        /search-worker-entry\.js$/,
        "export const WORKER_ENTRY_FILE_URL = globalThis.cubingWorkerUrl;",
      ),
    ],
  ),
  worker: await bundle(
    `import ${JSON.stringify(path.join(library, "dist/lib/cubing/chunks/search-worker-entry.js"))};`,
  ),
});

// 2. Pictures. Only the 2D view is used, so the 3D part (three.js) stays out.
save("picture-library.json", {
  page: await bundle(
    'import { TwistyPlayer } from "cubing/twisty"; globalThis.cubing = { TwistyPlayer };',
    [
      swap(
        "no-3d",
        /twisty-dynamic-3d-[^/\\]*\.js$/,
        'throw new Error("The 3D view is not in this build.");',
      ),
      swap(
        "no-worker",
        /search-worker-entry\.js$/,
        "export const WORKER_ENTRY_FILE_URL = undefined;",
      ),
    ],
  ),
});

// The bundler must have ended before Windows lets its folder go.
await stop();
if (!given) rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
