import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { Directory, File, Paths, type DownloadTask } from "expo-file-system";
import { startActivityAsync } from "expo-intent-launcher";
import * as Updates from "expo-updates";
import { useSyncExternalStore } from "react";
import { AppState, Linking } from "react-native";

import { APK, SITE } from "@/lib/site";

import { isNewer, isVersion, NOTHING, type NewVersion, type Problem } from "./versions";

// A new version of the app is a file that Android installs. The web version says which one is the
// newest (public/version.json). The file is loaded here, in the app, and then handed to Android.

const KEY = "cubemeet.new-version";
const APK_TYPE = "application/vnd.android.package-archive";
// Lets Android's installer read the file (FLAG_GRANT_READ_URI_PERMISSION).
const MAY_READ = 1;

// The version of the installed app itself. Expo Go has none, so there it is the one in app.json.
export const ownVersion: string | null =
  [Updates.runtimeVersion, Constants.expoConfig?.version].find(isVersion) ?? null;

// What this phone remembers.
type Saved = {
  // The version that ran last.
  ran?: string;
  // The question about this version was shown.
  asked?: string;
  // Its file was here, and the person chose Later.
  later?: string;
  // Android's installer was opened before, so it has asked for its permission.
  installed?: boolean;
};

let state: NewVersion = NOTHING;
const listeners = new Set<() => void>();
function change(next: Partial<NewVersion>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}
function listen(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function useNewVersion(): NewVersion {
  return useSyncExternalStore(
    listen,
    () => state,
    () => state,
  );
}

let saved: Saved = {};
async function read() {
  try {
    saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? "{}") as Saved;
  } catch {
    saved = {};
  }
}
function save(next: Saved) {
  saved = { ...saved, ...next };
  // Not saved: then it is only asked once more.
  AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
}

// The file has its own name only when all of it is here.
const folder = () => new Directory(Paths.cache, "new-version");
const whole = (version: string) => new File(folder(), "CubeMeet-" + version + ".apk");
function isHere(version: string): boolean {
  try {
    return whole(version).exists;
  } catch {
    return false;
  }
}
function clear() {
  try {
    if (folder().exists) folder().delete();
  } catch {
    // Android empties this folder itself when it needs the room.
  }
}

async function newest(): Promise<string | null> {
  try {
    const answer = await fetch(SITE + "/version.json?at=" + Date.now());
    if (!answer.ok) return null;
    const { version } = (await answer.json()) as { version?: unknown };
    return isVersion(version) ? version : null;
  } catch {
    return null;
  }
}

let looked = false;
// Once per start, when Home stands there. It opens the question itself, once per version.
export async function lookForNewVersion(): Promise<void> {
  if (looked || ownVersion === null) return;
  looked = true;
  await read();
  if (saved.ran !== ownVersion) {
    if (saved.ran) {
      clear();
      change({ updated: isNewer(ownVersion, saved.ran) });
    }
    save({ ran: ownVersion });
  }

  const version = await newest();
  if (version === null || !isNewer(version, ownVersion)) return;
  const ready = isHere(version);
  const open = ready ? saved.later !== version : saved.asked !== version;
  change({ version, step: ready ? "ready" : "ask", firstTime: !saved.installed, open });
  if (open) save({ asked: version });
}

// From Settings.
export function openNewVersion(): void {
  const { version } = state;
  if (version === null) return;
  // Android may have thrown the file away, or a try before this one failed.
  change({ open: true, step: isHere(version) ? "ready" : "ask", firstTime: !saved.installed });
}

// Later.
export function closeNewVersion(): void {
  if (state.version !== null && state.step === "ready") save({ later: state.version });
  change({ open: false });
}

let task: DownloadTask | null = null;

export function cancelDownload(): void {
  const old = task;
  task = null;
  old?.cancel();
  clear();
  change({ open: false });
}

export async function download(): Promise<void> {
  const { version } = state;
  if (version === null || task !== null) return;
  change({ step: "loading", share: 0 });
  let mine: DownloadTask | null = null;
  try {
    clear();
    folder().create({ intermediates: true });
    // Another name each time: a try that was cancelled may still be writing.
    const part = new File(folder(), Date.now() + ".part");
    mine = File.createDownloadTask(APK, part, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (task !== mine || totalBytes <= 0) return;
        const share = Math.floor((bytesWritten / totalBytes) * 100) / 100;
        if (share !== state.share) change({ share });
      },
    });
    task = mine;
    await mine.downloadAsync();
    if (task !== mine) return;
    part.moveSync(whole(version));
  } catch (error) {
    // Cancelled.
    if (mine !== null && task !== mine) return;
    task = null;
    clear();
    change({ step: "failed", problem: problemOf(error) });
    return;
  }
  task = null;
  change({ step: "ready", share: 1 });
  // Behind another app Android would not show its window. Then the dialog waits, with Install.
  if (AppState.currentState === "active") await install();
}

function problemOf(error: unknown): Problem {
  const text = String(error);
  if (/ENOSPC|no space/i.test(text)) return "space";
  // The server answered, but not with the file.
  return /HTTP \d/.test(text) ? "other" : "connection";
}

let installing = false;
// Opens Android's own window. When the person agrees there, Android closes the app and replaces it.
export async function install(): Promise<void> {
  const { version } = state;
  if (version === null || installing) return;
  if (!isHere(version)) {
    await download();
    return;
  }
  installing = true;
  try {
    const opened = startActivityAsync("android.intent.action.VIEW", {
      data: whole(version).contentUri,
      type: APK_TYPE,
      flags: MAY_READ,
    });
    // Android may close the app before it comes back from there.
    save({ installed: true });
    await opened;
  } catch {
    // This phone does not let the app do it: the browser loads the file.
    save({ installed: false });
    Linking.openURL(APK).catch(() => {});
  } finally {
    installing = false;
  }
}

export function updatedSeen(): void {
  change({ updated: false });
}
